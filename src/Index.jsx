import Calculator from './Calculator';
import NumberConverter from './NumberConverter';
import Graph from './Graph';
import Plot from './Plot';
import DescriptiveStatistics from './DescriptiveStatistics';
import EconomicData from './EconomicData';
import Gemini from './Gemini';
import DateFinder from './DateFinder';
import Landing from './Landing';
import { Routes, Route } from 'react-router-dom';

export default function Index() {
  return (
    <>
      <Routes>
        <Route path='/' element={<Landing />} />
        <Route path='/Calculator' element={<Calculator />} />
        <Route path='/NumberConverter' element={<NumberConverter />} />
        <Route path='/Graph' element={<Graph />} />
        <Route path='/Plot' element={<Plot />} />
        <Route
          path='/DescriptiveStatistics'
          element={<DescriptiveStatistics />}
        />
        <Route path='/EconomicData' element={<EconomicData />} />
        <Route path='/Gemini' element={<Gemini />} />
        <Route path='/Date' element={<DateFinder />} />
      </Routes>
    </>
  );
}
