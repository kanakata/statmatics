import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
const SUPPORTED_FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  log: Math.log,
  log10: Math.log10,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
};

function tokenizeExpression(expr) {
  const normalized = expr
    .replace(/\s+/g, '')
    .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
    .replace(/(\))(\d|[a-zA-Z(])/g, '$1*$2')
    .replace(/([xX])(\()/g, '$1*$2');

  const tokens = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (i < normalized.length) {
        const c = normalized[i];
        if (c >= '0' && c <= '9') {
          numStr += c;
          i++;
        } else if (c === '.' && dotCount === 0) {
          dotCount++;
          numStr += c;
          i++;
        } else {
          break;
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number "${numStr}"`);
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let ident = '';
      while (
        i < normalized.length &&
        ((normalized[i] >= 'a' && normalized[i] <= 'z') ||
          (normalized[i] >= 'A' && normalized[i] <= 'Z') ||
          (normalized[i] >= '0' && normalized[i] <= '9'))
      ) {
        ident += normalized[i];
        i++;
      }
      const lower = ident.toLowerCase();
      if (lower === 'x') {
        tokens.push({ type: 'var', name: 'x' });
      } else if (lower === 'pi') {
        tokens.push({ type: 'number', value: Math.PI });
      } else if (lower === 'e') {
        tokens.push({ type: 'number', value: Math.E });
      } else if (
        Object.prototype.hasOwnProperty.call(SUPPORTED_FUNCTIONS, lower)
      ) {
        tokens.push({ type: 'func', name: lower });
      } else {
        throw new Error(`Unknown identifier "${ident}"`);
      }
      continue;
    }

    if ('+-*/^(),'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return tokens;
}

function compileExpression(exprText) {
  const trimmed = exprText.trim();
  if (!trimmed) {
    throw new Error('Please enter an equation in terms of x.');
  }

  const tokens = tokenizeExpression(trimmed);
  let pos = 0;

  function peek() {
    return tokens[pos];
  }

  function consume(expectedValue) {
    const tok = tokens[pos];
    if (!tok || (expectedValue && tok.value !== expectedValue)) {
      throw new Error(`Expected "${expectedValue}"`);
    }
    pos++;
    return tok;
  }

  function parseAddSub() {
    let left = parseMulDiv();
    while (
      peek()?.type === 'punct' &&
      (peek().value === '+' || peek().value === '-')
    ) {
      const op = consume().value;
      const right = parseMulDiv();
      const prevLeft = left;
      left =
        op === '+'
          ? (x) => prevLeft(x) + right(x)
          : (x) => prevLeft(x) - right(x);
    }
    return left;
  }

  function parseMulDiv() {
    let left = parsePower();
    while (
      peek()?.type === 'punct' &&
      (peek().value === '*' || peek().value === '/')
    ) {
      const op = consume().value;
      const right = parsePower();
      const prevLeft = left;
      left =
        op === '*'
          ? (x) => prevLeft(x) * right(x)
          : (x) => {
              const denom = right(x);
              return denom === 0 ? NaN : prevLeft(x) / denom;
            };
    }
    return left;
  }

  function parsePower() {
    let base = parseUnary();
    if (peek()?.type === 'punct' && peek().value === '^') {
      consume('^');
      const exponent = parsePower(); // right-associative
      const prevBase = base;
      base = (x) => Math.pow(prevBase(x), exponent(x));
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === 'punct' && peek().value === '+') {
      consume('+');
      return parseUnary();
    }
    if (peek()?.type === 'punct' && peek().value === '-') {
      consume('-');
      const inner = parseUnary();
      return (x) => -inner(x);
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) {
      throw new Error('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      consume();
      const val = tok.value;
      return () => val;
    }

    if (tok.type === 'var') {
      consume();
      return (x) => x;
    }

    if (tok.type === 'func') {
      consume();
      consume('(');
      const argFn = parseAddSub();
      consume(')');
      const fn = SUPPORTED_FUNCTIONS[tok.name];
      return (x) => fn(argFn(x));
    }

    if (tok.type === 'punct' && tok.value === '(') {
      consume('(');
      const innerFn = parseAddSub();
      consume(')');
      return innerFn;
    }

    throw new Error(`Unexpected token "${tok.value}"`);
  }

  const evaluator = parseAddSub();
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token "${tokens[pos].value}"`);
  }

  // Smoke test at x = 1 to catch structural issues early
  evaluator(1);
  return evaluator;
}

function drawCartesianPlot(canvas, evaluator, xMin, xMax) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  // Background
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, width, height);

  const steps = Math.max(200, width);
  const samples = [];
  let yMin = Infinity;
  let yMax = -Infinity;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = xMin + t * (xMax - xMin);
    let y = NaN;
    try {
      y = evaluator(x);
    } catch {
      y = NaN;
    }
    samples.push({ x, y });
    if (Number.isFinite(y) && Math.abs(y) < 1e6) {
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
  }

  if (!Number.isFinite(yMin) || !Number.isFinite(yMax) || yMin === yMax) {
    yMin = -10;
    yMax = 10;
  } else {
    const pad = (yMax - yMin) * 0.1 || 1;
    yMin -= pad;
    yMax += pad;
  }

  const toCanvasX = (x) => ((x - xMin) / (xMax - xMin)) * width;
  const toCanvasY = (y) => height - ((y - yMin) / (yMax - yMin)) * height;

  // Grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  const gridDivisions = 10;
  for (let g = 0; g <= gridDivisions; g++) {
    const gx = (g / gridDivisions) * width;
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();

    const gy = (g / gridDivisions) * height;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // X and Y axes if visible
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 1.5;
  if (xMin <= 0 && xMax >= 0) {
    const zeroX = toCanvasX(0);
    ctx.beginPath();
    ctx.moveTo(zeroX, 0);
    ctx.lineTo(zeroX, height);
    ctx.stroke();
  }
  if (yMin <= 0 && yMax >= 0) {
    const zeroY = toCanvasY(0);
    ctx.beginPath();
    ctx.moveTo(0, zeroY);
    ctx.lineTo(width, zeroY);
    ctx.stroke();
  }

  // Curve
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let penDown = false;

  for (const pt of samples) {
    if (!Number.isFinite(pt.y) || Math.abs(pt.y) > 1e6) {
      penDown = false;
      continue;
    }
    const cx = toCanvasX(pt.x);
    const cy = toCanvasY(pt.y);
    if (!penDown) {
      ctx.moveTo(cx, cy);
      penDown = true;
    } else {
      ctx.lineTo(cx, cy);
    }
  }
  ctx.stroke();

  // Axis range labels
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px monospace';
  ctx.fillText(`x: [${xMin}, ${xMax}]`, 10, height - 10);
  ctx.fillText(`y: [${yMin.toFixed(2)}, ${yMax.toFixed(2)}]`, 10, 20);

  return samples;
}

export default function Graph() {
  const canvasRef = useRef(null);

  const [equation, setEquation] = useState('x^2');
  const [draftEquation, setDraftEquation] = useState('x^2');
  const [xMin, setXMin] = useState(-10);
  const [xMax, setXMax] = useState(10);
  const [modalMode, setModalMode] = useState('closed'); // 'closed' | 'chooser' | 'form'
  const [errorMsg, setErrorMsg] = useState('');
  const [summaryRows, setSummaryRows] = useState([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const compiled = compileExpression(equation);
      const samples = drawCartesianPlot(
        canvas,
        compiled,
        Number(xMin),
        Number(xMax)
      );
      setErrorMsg('');

      if (samples && samples.length > 0) {
        const sampleCount = 5;
        const step = Math.max(
          1,
          Math.floor((samples.length - 1) / sampleCount)
        );
        const points = [];
        for (let i = 0; i < samples.length; i += step) {
          const { x, y } = samples[i];
          const yText = Number.isFinite(y) ? Number(y.toFixed(4)) : 'undefined';
          points.push(`f(${Number(x.toFixed(2))}) = ${yText}`);
        }
        setSummaryRows([
          `Equation: y = ${equation}`,
          `Domain: [${xMin}, ${xMax}]`,
          ...points,
        ]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not plot equation.');
    }
  }, [equation, xMin, xMax]);

  function handleEquationSubmit(e) {
    e.preventDefault();
    const minVal = Number(xMin);
    const maxVal = Number(xMax);

    if (
      !Number.isFinite(minVal) ||
      !Number.isFinite(maxVal) ||
      minVal >= maxVal
    ) {
      setErrorMsg('Enter a valid range where X Min is less than X Max.');
      return;
    }

    try {
      compileExpression(draftEquation);
      setEquation(draftEquation.trim());
      setErrorMsg('');
      setModalMode('closed');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid equation.');
    }
  }

  return (
    <>
      <main className='graph'>
        <div className='graph'>
          <canvas ref={canvasRef} id='canvas' width={720} height={460} />
        </div>

        <div className='data'>
          <button type='button'>
            <Link to='/'>Back</Link>
          </button>
          <button
            type='button'
            onClick={() => {
              setDraftEquation(equation);
              setErrorMsg('');
              setModalMode('chooser');
            }}
          >
            Enter Equation
          </button>

          {errorMsg && <p role='alert'>{errorMsg}</p>}

          <ol>
            {summaryRows.map((item, idx) => (
              <li key={`${idx}-${item}`}>{item}</li>
            ))}
          </ol>
        </div>
      </main>

      {modalMode === 'chooser' && (
        <div
          className='dialog open'
          role='dialog'
          aria-modal='true'
          aria-label='Graph options'
        >
          <button type='button' onClick={() => setModalMode('form')}>
            equation
          </button>
          <button
            type='button'
            className='close'
            onClick={() => setModalMode('closed')}
          >
            close
          </button>
        </div>
      )}

      {modalMode === 'form' && (
        <div
          className='dialog open'
          role='dialog'
          aria-modal='true'
          aria-label='Enter equation'
        >
          <form className='data-form' onSubmit={handleEquationSubmit}>
            <label htmlFor='equation-input'>
              <span>Equation y = f(x)</span>
              <input
                id='equation-input'
                type='text'
                value={draftEquation}
                placeholder='e.g. x^2 - 4, sin(x), 2*x + 1'
                onChange={(e) => setDraftEquation(e.target.value)}
                required
              />
            </label>

            <label htmlFor='xmin-input'>
              <span>X Min</span>
              <input
                id='xmin-input'
                type='number'
                step='any'
                value={xMin}
                onChange={(e) => setXMin(e.target.value)}
                required
              />
            </label>

            <label htmlFor='xmax-input'>
              <span>X Max</span>
              <input
                id='xmax-input'
                type='number'
                step='any'
                value={xMax}
                onChange={(e) => setXMax(e.target.value)}
                required
              />
            </label>

            {errorMsg && <p role='alert'>{errorMsg}</p>}

            <button type='submit'>Plot Equation</button>
            <button type='button' onClick={() => setModalMode('closed')}>
              Close
            </button>
          </form>
        </div>
      )}
    </>
  );
}
