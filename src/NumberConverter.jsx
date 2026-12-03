import { useMemo, useState } from 'react';
import Numbers from './javascript/numbers/numbers';
import { Link } from 'react-router-dom';

const CONVERTERS = [
  {
    id: 'dec2bin',
    title: 'Decimal to binary',
    placeholder: 'Enter decimal number',
    buttonText: 'Convert to Binary',
    outputLabel: 'Binary Output',
    baseFrom: 10,
    baseTo: 2,
    pattern: /^-?\d+$/,
    invalidMessage: 'Enter a valid base-10 integer',
    methodName: 'dec2bin',
  },
  {
    id: 'dec2hex',
    title: 'Decimal to hexadecimal',
    placeholder: 'Enter decimal number',
    buttonText: 'Convert to hexadecimal',
    outputLabel: 'Hexadecimal Output',
    baseFrom: 10,
    baseTo: 16,
    pattern: /^-?\d+$/,
    invalidMessage: 'Enter a valid base-10 integer',
    methodName: 'dec2hex',
  },
  {
    id: 'dec2octal',
    title: 'Decimal to octal',
    placeholder: 'Enter decimal number',
    buttonText: 'Convert to octal',
    outputLabel: 'Octal Output',
    baseFrom: 10,
    baseTo: 8,
    pattern: /^-?\d+$/,
    invalidMessage: 'Enter a valid base-10 integer',
    methodName: 'dec2octal',
  },
  {
    id: 'bin2dec',
    title: 'Binary to decimal',
    placeholder: 'Enter binary number',
    buttonText: 'Convert to Decimal',
    outputLabel: 'Decimal Output',
    baseFrom: 2,
    baseTo: 10,
    pattern: /^-?[01]+$/,
    invalidMessage: 'Enter a valid binary integer (0s and 1s)',
    methodName: 'bin2dec',
  },
  {
    id: 'hex2dec',
    title: 'Hexadecimal to decimal',
    placeholder: 'Enter hexadecimal number',
    buttonText: 'Convert to Decimal',
    outputLabel: 'Decimal Output',
    baseFrom: 16,
    baseTo: 10,
    pattern: /^-?[0-9a-fA-F]+$/,
    invalidMessage: 'Enter a valid hex integer (0-9, A-F)',
    methodName: 'hex2dec',
  },
  {
    id: 'oct2dec',
    title: 'Octal to decimal',
    placeholder: 'Enter octal number',
    buttonText: 'Convert to Decimal',
    outputLabel: 'Decimal Output',
    baseFrom: 8,
    baseTo: 10,
    pattern: /^-?[0-7]+$/,
    invalidMessage: 'Enter a valid octal integer (0-7)',
    methodName: 'oct2dec',
  },
];

const INITIAL_VALUES = Object.fromEntries(CONVERTERS.map((c) => [c.id, '']));

export default function Graph() {
  const converter = useMemo(() => new Numbers(), []);
  const [inputs, setInputs] = useState(INITIAL_VALUES);
  const [outputs, setOutputs] = useState(INITIAL_VALUES);

  function handleInputChange(id, value) {
    setInputs((prev) => ({ ...prev, [id]: value }));
  }

  function runConversion(config) {
    const raw = inputs[config.id].trim();
    if (!raw) {
      setOutputs((prev) => ({ ...prev, [config.id]: '' }));
      return;
    }

    if (!config.pattern.test(raw)) {
      setOutputs((prev) => ({ ...prev, [config.id]: config.invalidMessage }));
      return;
    }

    try {
      // Use custom Numbers class method if present, with safe parseInt fallback
      if (typeof converter[config.methodName] === 'function') {
        const res = converter[config.methodName](raw);
        setOutputs((prev) => ({ ...prev, [config.id]: String(res) }));
        return;
      }

      const negative = raw.startsWith('-');
      const unsigned = negative ? raw.slice(1) : raw;
      const parsed = parseInt(unsigned, config.baseFrom);

      if (Number.isNaN(parsed)) {
        throw new Error(config.invalidMessage);
      }

      const signedValue = negative ? -parsed : parsed;
      const converted =
        config.baseTo === 10
          ? String(signedValue)
          : signedValue.toString(config.baseTo).toUpperCase();

      setOutputs((prev) => ({ ...prev, [config.id]: converted }));
    } catch (err) {
      setOutputs((prev) => ({
        ...prev,
        [config.id]: err.message || config.invalidMessage,
      }));
    }
  }

  return (
    <>
      <nav>
        <h1>
          (<span>●</span>&apos;◡&apos;<span>●</span>) <span>__ Stat</span>Matics
        </h1>
        <div className='links'>
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            github
          </a>
          <Link to='/'>Home</Link>
        </div>
      </nav>

      <header>
        <h1>
          ^_~ Welcome to <span>Stat</span>Matics <span>number converter</span>
        </h1>
        <p>
          Use,{' '}
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            contribute
          </a>{' '}
          and grow ^_~.
        </p>
        <p>
          <span>Notice !!</span>
          Feel free to fix (▀̿Ĺ̯▀̿ ̿) any bug you encounter.
        </p>
      </header>

      <div className='number-converter'>
        {CONVERTERS.map((config) => (
          <div key={config.id} className={`${config.id} input`}>
            <h1>{config.title}</h1>
            <input
              type='text'
              id={config.id}
              value={inputs[config.id]}
              placeholder={config.placeholder}
              onChange={(e) => handleInputChange(config.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  runConversion(config);
                }
              }}
            />
            <button
              type='button'
              className='convertButton'
              data-type={config.id}
              onClick={() => runConversion(config)}
            >
              {config.buttonText}
            </button>
            <h2>
              {config.outputLabel}:{' '}
              <span id={`${config.id}-output`}>{outputs[config.id]}</span>
            </h2>
          </div>
        ))}
      </div>
    </>
  );
}
