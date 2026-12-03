import { Link } from 'react-router-dom';
export default function DescriptiveStatistics() {
  return (
    <>
      <nav>
        <h1>
          (<span>●</span>'◡'<span>●</span>) <span>__ Stat</span>Matics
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
          ^_~ Welcome to <span>Stat</span>Matics{' '}
          <span>descriptive statistics</span>.
        </h1>
        <p>
          Use,
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            contribute
          </a>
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
    </>
  );
}
