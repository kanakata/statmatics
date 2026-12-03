import { useState } from 'react';
import { Link } from 'react-router-dom';

function formatBirthDay(yearStr, monthStr, dayStr) {
  const year = Number(yearStr.trim());
  const month = Number(monthStr.trim());
  const day = Number(dayStr.trim());

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return 'Enter a valid year, month (1-12), and day';
  }

  const date = new Date(year, month - 1, day);

  // Reject rollover dates like Feb 30 or Apr 31
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return 'That calendar date does not exist';
  }

  return date.toDateString();
}

export default function DateFinder() {
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [output, setOutput] = useState('');

  function handleFindDay() {
    setOutput(formatBirthDay(year, month, day));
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
          <Link to='/'>Back</Link>
        </div>
      </nav>

      <header>
        <h1>
          ^_~ Welcome to <span>Stat</span>Matics <span>date finder</span>
        </h1>
        <p>
          Use,{' '}
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            contribute
          </a>{' '}
          and grow ^_~.
        </p>
        <p>
          <span
            style={{
              background: 'red',
              color: 'white',
              padding: '4px',
              borderRadius: '2px',
            }}
          >
            Notice !!
          </span>
          Feel free to fix (▀̿Ĺ̯▀̿ ̿) any bug you encounter.
        </p>
      </header>

      <div className='number-converter'>
        <div className='input'>
          <h1>Find out your birth day</h1>
          <input
            type='text'
            placeholder='Enter the year'
            id='year'
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
          <input
            type='text'
            placeholder='Enter the month'
            id='month'
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <input
            type='text'
            placeholder='Enter the day'
            id='day'
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <button type='button' className='find' onClick={handleFindDay}>
            Find day
          </button>
          <h2>
            You were born on a: <span id='day-output'>{output}</span>
          </h2>
        </div>
      </div>
    </>
  );
}
