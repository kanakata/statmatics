import { useEffect, useRef, useState } from 'react';
import Clear from './assets/clear.png';
import Stack from './javascript/data-structures/Stack';

const OPERATORS = new Set(['+', '-', '*', '/']);
const DIGITS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.']);

// Safe arithmetic evaluator supporting +, -, *, / and parentheses (no eval)
function evaluateExpression(rawExpr) {
  const cleaned = rawExpr.replace(/×/g, '*').replace(/÷/g, '/').trim();
  if (!cleaned) return '';

  // Allow only digits, whitespace, decimal points, +, -, *, /, and parentheses
  if (!/^[0-9+\-*/().\s]+$/.test(cleaned)) {
    throw new Error('Invalid characters in expression');
  }

  // Prevent trailing operator issues like "12+"
  if (/[+\-*/.(]\s*$/.test(cleaned.replace(/\)\s*$/, ''))) {
    throw new Error('Incomplete expression');
  }

  // Recursive descent parser for +, -, *, /, and unary +/-
  let index = 0;

  function skipWhitespace() {
    while (index < cleaned.length && /\s/.test(cleaned[index])) {
      index++;
    }
  }

  function parseExpression() {
    let value = parseTerm();
    while (true) {
      skipWhitespace();
      const op = cleaned[index];
      if (op === '+' || op === '-') {
        index++;
        const right = parseTerm();
        value = op === '+' ? value + right : value - right;
      } else {
        break;
      }
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (true) {
      skipWhitespace();
      const op = cleaned[index];
      if (op === '*' || op === '/') {
        index++;
        const right = parseFactor();
        if (op === '/' && right === 0) {
          throw new Error('Division by zero');
        }
        value = op === '*' ? value * right : value / right;
      } else {
        break;
      }
    }
    return value;
  }

  function parseFactor() {
    skipWhitespace();
    const ch = cleaned[index];

    if (ch === '+') {
      index++;
      return parseFactor();
    }
    if (ch === '-') {
      index++;
      return -parseFactor();
    }
    if (ch === '(') {
      index++;
      const inner = parseExpression();
      skipWhitespace();
      if (cleaned[index] !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      index++;
      return inner;
    }

    const start = index;
    let hasDot = false;
    while (index < cleaned.length) {
      const c = cleaned[index];
      if (c >= '0' && c <= '9') {
        index++;
      } else if (c === '.' && !hasDot) {
        hasDot = true;
        index++;
      } else {
        break;
      }
    }

    if (start === index) {
      throw new Error('Expected number');
    }

    const num = Number(cleaned.slice(start, index));
    if (!Number.isFinite(num)) {
      throw new Error('Number out of range');
    }
    return num;
  }

  const result = parseExpression();
  skipWhitespace();
  if (index < cleaned.length) {
    throw new Error('Unexpected trailing token');
  }
  return Number.isInteger(result)
    ? String(result)
    : String(Number(result.toFixed(10)));
}

function computeFactorial(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error('Factorial requires an integer from 0 to 170');
  }
  let acc = 1;
  for (let i = 2; i <= n; i++) {
    acc *= i;
  }
  return String(acc);
}

const KEYPAD = [
  { value: '%', label: '%', title: 'percentage', className: 'input' },
  { value: 'CE', label: 'CE', title: 'reset', className: 'input' },
  { value: 'C', label: 'C', title: 'clear output', className: 'input' },
  {
    value: 'del',
    label: <img src={Clear} alt='clear-input' />,
    title: 'delete last character',
    className: 'input',
  },
  { value: 'root', label: '√', title: 'square root', className: 'input' },
  {
    value: 'pow',
    label: (
      <>
        x<sup>2</sup>
      </>
    ),
    title: 'square',
    className: 'input',
  },
  { value: 'fact', label: 'x!', title: 'factorial', className: 'input' },
  { value: '/', label: '÷', title: 'divide', className: 'input' },
  { value: '7', label: '7', title: 'seven', className: 'input num' },
  { value: '8', label: '8', title: 'eight', className: 'input num' },
  { value: '9', label: '9', title: 'nine', className: 'input num' },
  { value: '*', label: '×', title: 'multiplication', className: 'input' },
  { value: '4', label: '4', title: 'four', className: 'input num' },
  { value: '5', label: '5', title: 'five', className: 'input num' },
  { value: '6', label: '6', title: 'six', className: 'input num' },
  { value: '-', label: '-', title: 'subtraction', className: 'input' },
  { value: '1', label: '1', title: 'one', className: 'input num' },
  { value: '2', label: '2', title: 'two', className: 'input num' },
  { value: '3', label: '3', title: 'three', className: 'input num' },
  { value: '+', label: '+', title: 'addition', className: 'input' },
  {
    value: 'BACK',
    label: 'Back',
    title: 'back button',
    className: 'input',
    isBack: true,
  },
  { value: '0', label: '0', title: 'zero', className: 'input num' },
  { value: '.', label: '.', title: 'decimal', className: 'input num' },
  { value: '=', label: '=', title: 'equals', className: 'input num' },
];

export default function Calculator() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [resultMeta, setResultMeta] = useState('value');
  const stackRef = useRef(new Stack());

  function handleInput(key) {
    const stack = stackRef.current;

    if (key === 'BACK') {
      window.history.back();
      return;
    }

    if (key === 'CE') {
      setExpression('');
      setResult('');
      setResultMeta('value');
      if (typeof stack.clear === 'function') stack.clear();
      return;
    }

    if (key === 'C') {
      setResult('');
      setResultMeta('value');
      if (typeof stack.clear === 'function') stack.clear();
      return;
    }

    if (key === 'del') {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }

    if (key === 'pow') {
      try {
        const base = Number(result || evaluateExpression(expression));
        if (Number.isNaN(base)) throw new Error('Invalid number');
        const squared = String(base * base);
        setResult(squared);
        setResultMeta('answer');
        if (typeof stack.add === 'function') stack.add(squared);
      } catch (err) {
        setResult(err.message);
        setResultMeta('error');
      }
      return;
    }

    if (key === 'root') {
      try {
        const base = Number(result || evaluateExpression(expression));
        if (Number.isNaN(base) || base < 0)
          throw new Error('Invalid root input');
        const root = String(Math.sqrt(base));
        setResult(root);
        setResultMeta('answer');
        if (typeof stack.add === 'function') stack.add(root);
      } catch (err) {
        setResult(err.message);
        setResultMeta('error');
      }
      return;
    }

    if (key === 'fact') {
      try {
        const target = result || evaluateExpression(expression);
        const fact = computeFactorial(target);
        setResult(fact);
        setResultMeta('answer');
        if (typeof stack.add === 'function') stack.add(fact);
      } catch (err) {
        setResult(err.message);
        setResultMeta('error');
      }
      return;
    }

    if (key === '%') {
      try {
        const current = Number(result || evaluateExpression(expression));
        if (Number.isNaN(current)) throw new Error('Invalid percentage');
        const percent = String(current / 100);
        setResult(percent);
        setResultMeta('answer');
        if (typeof stack.add === 'function') stack.add(percent);
      } catch (err) {
        setResult(err.message);
        setResultMeta('error');
      }
      return;
    }

    if (key === '=') {
      try {
        const evaluated = evaluateExpression(expression);
        setResult(evaluated);
        setResultMeta('answer');
        if (typeof stack.add === 'function') stack.add(evaluated);
      } catch (err) {
        setResult(err.message);
        setResultMeta('error');
      }
      return;
    }

    // Standard digit, decimal, or operator input
    const hasHistory = typeof stack.empty === 'function' && !stack.empty();
    if (hasHistory) {
      const previousValue = stack.get();
      setExpression(`${previousValue}${key}`);
      setResult(key);
      setResultMeta('value');
      if (typeof stack.clear === 'function') stack.clear();
    } else {
      setExpression((prev) => prev + key);
      setResult(key);
      setResultMeta('value');
    }
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (DIGITS.has(event.key) || OPERATORS.has(event.key)) {
        handleInput(event.key);
        return;
      }

      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        handleInput('del');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        handleInput('=');
      } else if (event.key === 'Escape') {
        window.history.back();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className='standard-calculator'>
      <main>
        <div className='display'>
          <div className='expression-display'>
            <span className='meta'>expression</span>
            <span className='expression'>{expression}</span>
          </div>
          <div className='result-display'>
            <span className='meta'>{resultMeta}</span>
            <span className='result'>{result}</span>
          </div>
        </div>

        <div className='inputs'>
          {KEYPAD.map((btn) => (
            <button
              key={btn.value}
              type='button'
              data-value={btn.value}
              className={btn.className}
              title={btn.title}
              style={btn.isBack ? { background: 'red' } : undefined}
              onClick={() => handleInput(btn.value)}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
