import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Plt from './javascript/plot/plt';
import NonGrouped from './javascript/qualitative-analysis/descriptive-statistics/non-grouped-data';

const DEFAULT_DATA = [97, 80, 91, 87, 86, 93, 84, 81];
const DEFAULT_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
  '#60a5fa',
];
const DEFAULT_LABELS = [
  'math',
  'kis',
  'phy',
  'eng',
  'bus',
  'chem',
  'geo',
  'bio',
];

const CHART_TYPES = [
  { value: 'bar', label: 'Bar' },
  { value: 'hbar', label: 'Horizontal Bar' },
  { value: 'line', label: 'Line' },
  { value: 'scatter', label: 'Scatter' },
  { value: 'pie', label: 'Pie' },
];

function createEmptyRows(count) {
  const safeCount = Math.max(1, Math.min(100, Number.parseInt(count, 10) || 1));
  return Array.from({ length: safeCount }, (_, idx) => ({
    id: idx,
    value: '',
    label: `item ${idx + 1}`,
    color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
  }));
}

function safeStat(fn) {
  try {
    const val = fn();
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'number' && !Number.isNaN(val)) {
      return Number.isInteger(val)
        ? String(val)
        : String(Number(val.toFixed(4)));
    }
    return String(val);
  } catch {
    return 'N/A';
  }
}

export default function DescriptiveStatistics() {
  const [dataset, setDataset] = useState(DEFAULT_DATA);
  const [labels, setLabels] = useState(DEFAULT_LABELS);
  const [colors, setColors] = useState(DEFAULT_COLORS);
  const [chartType, setChartType] = useState('bar');
  const [showGrid, setShowGrid] = useState(true);

  const [modalStep, setModalStep] = useState('closed'); // 'closed' | 'chooser' | 'length' | 'entries'
  const [lengthInput, setLengthInput] = useState('5');
  const [draftRows, setDraftRows] = useState([]);
  const [formError, setFormError] = useState('');

  const graphContainerRef = useRef(null);
  const pltInstanceRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = graphContainerRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    container.replaceChildren(canvas);
    canvasRef.current = canvas;

    pltInstanceRef.current = new Plt(canvas, {
      type: chartType,
      data: dataset,
      bar_colors: colors,
      data_labels: labels,
      yScale: 10,
      grid: showGrid,
    });

    return () => {
      pltInstanceRef.current?.destroy();
      pltInstanceRef.current = null;
      canvasRef.current = null;
      container.replaceChildren();
    };
  }, []);

  useEffect(() => {
    if (!pltInstanceRef.current) return;
    pltInstanceRef.current.update({
      type: chartType,
      data: dataset,
      bar_colors: colors,
      data_labels: labels,
      yScale: 10,
      grid: showGrid,
    });
  }, [chartType, dataset, colors, labels, showGrid]);

  const summaryItems = useMemo(() => {
    const statistics = new NonGrouped(dataset);
    return [
      {
        label: 'Arithmetic Mean',
        value: safeStat(() => statistics.arithmeticMean()),
      },
      {
        label: 'Geometric Mean',
        value: safeStat(() => statistics.geometricMean()),
      },
      {
        label: 'Harmonic Mean',
        value: safeStat(() => statistics.harmonicMean()),
      },
      { label: 'Median', value: safeStat(() => statistics.median()) },
      { label: 'Mode', value: safeStat(() => statistics.mode()) },
      { label: 'Range', value: safeStat(() => statistics.range()) },
      { label: 'Variance', value: safeStat(() => statistics.variance()) },
      {
        label: 'Standard Deviation',
        value: safeStat(() => statistics.standardDeviation()),
      },
    ];
  }, [dataset]);

  function openChooser() {
    setFormError('');
    setModalStep('chooser');
  }

  function startUngroupedLength() {
    setFormError('');
    setModalStep('length');
  }

  function handleLengthSubmit(e) {
    e.preventDefault();
    const parsed = Number.parseInt(lengthInput, 10);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      setFormError('Enter a whole number between 1 and 100.');
      return;
    }
    setFormError('');
    setDraftRows(createEmptyRows(parsed));
    setModalStep('entries');
  }

  function updateDraftRow(id, field, nextVal) {
    setDraftRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: nextVal } : row))
    );
  }

  function handleDataSubmit(e) {
    e.preventDefault();
    const nextValues = draftRows.map((row) => Number(row.value));
    if (nextValues.some((n) => Number.isNaN(n))) {
      setFormError('Every data entry must be a valid number.');
      return;
    }

    const nextLabels = draftRows.map(
      (row, i) => row.label.trim() || `item ${i + 1}`
    );
    const nextColors = draftRows.map((row) => row.color);

    setDataset(nextValues);
    setLabels(nextLabels);
    setColors(nextColors);
    setFormError('');
    setModalStep('closed');
  }

  function handleResetSample() {
    setDataset(DEFAULT_DATA);
    setLabels(DEFAULT_LABELS);
    setColors(DEFAULT_COLORS);
    setFormError('');
  }

  function closeModal() {
    setFormError('');
    setModalStep('closed');
  }

  return (
    <>
      <main className='plot'>
        <div className='graph' ref={graphContainerRef} />

        <div className='data'>
          <Link to='/' className='action-link'>
            Back
          </Link>
          <button type='button' onClick={openChooser}>
            Add Data
          </button>
          <button type='button' onClick={handleResetSample}>
            Reset Sample
          </button>

          <label className='control-field' htmlFor='chart-type-select'>
            <span>Chart Type</span>
            <select
              id='chart-type-select'
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
            >
              {CHART_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button type='button' onClick={() => setShowGrid((prev) => !prev)}>
            Grid: {showGrid ? 'On' : 'Off'}
          </button>

          <h1>Your Data Summary</h1>
          <ol>
            {summaryItems.map((item) => (
              <li key={item.label}>
                {item.label}: {item.value}
              </li>
            ))}
          </ol>
        </div>
      </main>

      {modalStep === 'chooser' && (
        <div
          className='dialog open'
          role='dialog'
          aria-modal='true'
          aria-label='Choose data type'
        >
          <button
            type='button'
            onClick={() =>
              setFormError('Grouped data mode is not implemented yet.')
            }
          >
            grouped data
          </button>
          <button type='button' onClick={startUngroupedLength}>
            ungrouped data
          </button>
          <button type='button' className='close' onClick={closeModal}>
            close
          </button>
          {formError && <p role='alert'>{formError}</p>}
        </div>
      )}

      {modalStep === 'length' && (
        <div
          id='ungrouped-length'
          role='dialog'
          aria-modal='true'
          aria-label='Dataset length'
        >
          <form className='data-form' onSubmit={handleLengthSubmit}>
            <label htmlFor='length'>Length:</label>
            <input
              type='number'
              id='length'
              name='length'
              min='1'
              max='100'
              value={lengthInput}
              onChange={(e) => setLengthInput(e.target.value)}
              required
            />
            {formError && <p role='alert'>{formError}</p>}
            <button type='submit'>Submit</button>
            <button type='button' onClick={closeModal}>
              close
            </button>
          </form>
        </div>
      )}

      {modalStep === 'entries' && (
        <div
          className='dialog open'
          role='dialog'
          aria-modal='true'
          aria-label='Enter ungrouped data'
        >
          <form className='data-form' onSubmit={handleDataSubmit}>
            {draftRows.map((row, idx) => (
              <label key={row.id}>
                <span>Row {idx + 1}</span>
                <input
                  type='color'
                  value={row.color}
                  aria-label={`Color for row ${idx + 1}`}
                  onChange={(e) =>
                    updateDraftRow(row.id, 'color', e.target.value)
                  }
                />
                <input
                  type='number'
                  step='any'
                  placeholder={`data ${idx + 1}`}
                  value={row.value}
                  onChange={(e) =>
                    updateDraftRow(row.id, 'value', e.target.value)
                  }
                  required
                />
                <input
                  type='text'
                  placeholder={`label ${idx + 1}`}
                  value={row.label}
                  onChange={(e) =>
                    updateDraftRow(row.id, 'label', e.target.value)
                  }
                />
              </label>
            ))}
            {formError && <p role='alert'>{formError}</p>}
            <button type='submit'>Submit</button>
            <button type='button' onClick={closeModal}>
              close
            </button>
          </form>
        </div>
      )}
    </>
  );
}
