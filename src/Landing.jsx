import { Link  } from "react-router-dom";
export default function Landing() {
    const spanStyle = {
      background: 'lightgreen',
      color: 'white',
      padding: '5px',
      marginRight: '4px',
      borderRadius: '3px',
    };
  return (
    <div>
      <nav>
        <h1>
          (<span>●</span>'◡'<span>●</span>) <span>__ Stat</span>Matics
        </h1>
        <div className='links'>
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            github
          </a>
        </div>
      </nav>

      <header>
        <h1>
          ^_~ Welcome to <span>Stat</span>Matics.
        </h1>
        <p>
          Use,
          <a href='https://github.com/kanakata/javascript-and-statistics-'>
            contribute
          </a>
          and grow ^_~.
        </p>
        <p>
          <span style={spanStyle}>Notice !!</span>
          Feel free to fix (▀̿Ĺ̯▀̿ ̿) any bug you encounter.
        </p>
      </header>
      <main className='app'>
        <div className='links'>
          <div className='link'>
            <Link to='/Calculator'>Standard Calculator</Link>
          </div>

          <div className='link'>
            <Link to='/NumberConverter'>Number converter</Link>
          </div>

          <div className='link'>
            <Link to='/Graph'>Graphing</Link>
          </div>

          <div className='link'>
            <Link to='/Plot'>Ploting</Link>
          </div>

          <div className='link'>
            <Link to='/DescriptiveStatistics'>Descriptive statistics</Link>
          </div>
          <div className='link'>
            <Link to='/EconomicData'>Economic data</Link>
          </div>
          <div className='link'>
            <Link to='/Gemini'>Gemini</Link>
          </div>

          <div className='link'>
            <Link to='/Date'>Find out your birth day</Link>
          </div>
        </div>
      </main>
    </div>
  );
}