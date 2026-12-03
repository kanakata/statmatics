const DEFAULT_PALETTE = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
  '#60a5fa',
];

export default class Plt {
  #canvas;
  #ctx;
  #width;
  #height;
  #paddingTop = 28;
  #paddingBottom = 42;
  #paddingRight = 24;
  #axisPadding = 56;
  #yScale;
  #chartType;
  #data;
  #labels;
  #barColors;
  #showGrid;

  constructor(canvas, options = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') {
      throw new Error('Plt requires a valid HTMLCanvasElement.');
    }

    const parent = canvas.parentElement;
    const logicalWidth = Math.max(
      260,
      (parent?.clientWidth || canvas.width || 640) - 20
    );
    const logicalHeight = Math.max(
      220,
      (parent?.clientHeight || canvas.height || 420) - 20
    );
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(logicalWidth * dpr);
    canvas.height = Math.round(logicalHeight * dpr);
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;

    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.#width = logicalWidth;
    this.#height = logicalHeight;
    this.#chartType = String(options.type || 'bar').toLowerCase();
    this.#data = Array.isArray(options.data)
      ? options.data.map(Number).filter(Number.isFinite)
      : [];
    this.#labels = Array.isArray(options.data_labels)
      ? options.data_labels
      : [];
    this.#barColors = Array.isArray(options.bar_colors)
      ? options.bar_colors
      : null;
    this.#showGrid = Boolean(options.grid);

    const rawScale = Number(options.yScale);
    this.#yScale = Number.isFinite(rawScale) && rawScale >= 5 ? rawScale : 10;

    this.#render();
  }

  #render() {
    const ctx = this.#ctx;
    ctx.clearRect(0, 0, this.#width, this.#height);

    // Subtle dark-slate canvas backdrop
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, this.#width, this.#height);

    if (this.#data.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'No numeric data to plot',
        this.#width / 2,
        this.#height / 2
      );
      return;
    }

    if (this.#chartType === 'pie') {
      this.#drawPieChart();
    } else {
      this.#drawBarChart();
    }
  }

  #getBarMetrics() {
    const plotLeft = this.#axisPadding;
    const plotRight = this.#width - this.#paddingRight;
    const plotTop = this.#paddingTop;
    const plotBottom = this.#height - this.#paddingBottom;

    const plotWidth = Math.max(60, plotRight - plotLeft);
    const plotHeight = Math.max(60, plotBottom - plotTop);

    const maxVal = Math.max(0, ...this.#data);
    const ySegments = Math.max(
      1,
      Math.ceil((maxVal || this.#yScale) / this.#yScale)
    );
    const yMaxPlotted = ySegments * this.#yScale;

    const xCount = this.#data.length;
    const xStep = plotWidth / xCount;

    return {
      plotLeft,
      plotRight,
      plotTop,
      plotBottom,
      plotWidth,
      plotHeight,
      ySegments,
      yMaxPlotted,
      xCount,
      xStep,
    };
  }

  #drawBarChart() {
    const m = this.#getBarMetrics();

    if (this.#showGrid) {
      this.#drawGrid(m);
    }

    this.#drawAxes(m);
    this.#drawBars(m);
    this.#drawBarLabels(m);
  }

  #drawGrid(m) {
    const ctx = this.#ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);

    // Horizontal grid lines
    for (let i = 1; i <= m.ySegments; i++) {
      const y = m.plotBottom - (i / m.ySegments) * m.plotHeight;
      ctx.beginPath();
      ctx.moveTo(m.plotLeft, y);
      ctx.lineTo(m.plotRight, y);
      ctx.stroke();
    }

    // Vertical column dividers
    for (let i = 1; i < m.xCount; i++) {
      const x = m.plotLeft + i * m.xStep;
      ctx.beginPath();
      ctx.moveTo(x, m.plotTop);
      ctx.lineTo(x, m.plotBottom);
      ctx.stroke();
    }

    ctx.restore();
  }

  #drawAxes(m) {
    const ctx = this.#ctx;
    ctx.save();

    // Axis lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(m.plotLeft, m.plotTop);
    ctx.lineTo(m.plotLeft, m.plotBottom);
    ctx.lineTo(m.plotRight, m.plotBottom);
    ctx.stroke();

    // Y ticks and labels
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= m.ySegments; i++) {
      const val = i * this.#yScale;
      const y = m.plotBottom - (val / m.yMaxPlotted) * m.plotHeight;

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.plotLeft - 5, y);
      ctx.lineTo(m.plotLeft, y);
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(String(val), m.plotLeft - 9, y);
    }

    ctx.restore();
  }

  #drawBars(m) {
    const ctx = this.#ctx;
    const gap = Math.max(6, Math.min(18, m.xStep * 0.2));
    const barWidth = Math.max(8, m.xStep - gap);

    ctx.save();
    for (let i = 0; i < m.xCount; i++) {
      const value = Math.max(0, this.#data[i]);
      const barHeight = (value / m.yMaxPlotted) * m.plotHeight;
      const x = m.plotLeft + i * m.xStep + gap / 2;
      const y = m.plotBottom - barHeight;

      const fill =
        this.#barColors && this.#barColors[i]
          ? this.#barColors[i]
          : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];

      ctx.fillStyle = fill;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, barWidth, barHeight);

      // Value readout above bar
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        String(this.#data[i]),
        x + barWidth / 2,
        Math.max(m.plotTop + 12, y - 4)
      );
    }
    ctx.restore();
  }

  #drawBarLabels(m) {
    const ctx = this.#ctx;
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let i = 0; i < m.xCount; i++) {
      const label = this.#labels[i] ?? `#${i + 1}`;
      const centerX = m.plotLeft + (i + 0.5) * m.xStep;
      ctx.fillText(String(label), centerX, m.plotBottom + 8, m.xStep - 4);
    }
    ctx.restore();
  }

  #drawPieChart() {
    const ctx = this.#ctx;
    const positiveData = this.#data.map((v) => Math.max(0, v));
    const total = positiveData.reduce((acc, v) => acc + v, 0);

    if (total <= 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'Total must be greater than zero for pie chart',
        this.#width / 2,
        this.#height / 2
      );
      return;
    }

    const legendWidth = this.#width >= 520 ? 150 : 0;
    const availableWidth = this.#width - legendWidth - 32;
    const availableHeight = this.#height - 36;
    const radius = Math.max(
      48,
      Math.min(availableWidth, availableHeight) * 0.42
    );

    const cx = 16 + availableWidth / 2;
    const cy = this.#height / 2;

    let currentAngle = -Math.PI / 2;

    ctx.save();
    positiveData.forEach((value, i) => {
      const sliceAngle = (value / total) * Math.PI * 2;
      const endAngle = currentAngle + sliceAngle;
      const color =
        this.#barColors && this.#barColors[i]
          ? this.#barColors[i]
          : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];

      // Draw wedge
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, currentAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.strokeStyle = '#0b1220';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Percentage label inside wedge if large enough
      const pct = Math.round((value / total) * 100);
      if (pct >= 7) {
        const midAngle = currentAngle + sliceAngle / 2;
        const labelRadius = radius * 0.62;
        const lx = cx + Math.cos(midAngle) * labelRadius;
        const ly = cy + Math.sin(midAngle) * labelRadius;

        ctx.fillStyle = '#070b12';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${pct}%`, lx, ly);
      }

      currentAngle = endAngle;
    });

    // Side legend on wider canvases
    if (legendWidth > 0) {
      const legendX = this.#width - legendWidth;
      const startY = Math.max(24, cy - (positiveData.length * 24) / 2);

      positiveData.forEach((value, i) => {
        const y = startY + i * 24;
        const color =
          this.#barColors && this.#barColors[i]
            ? this.#barColors[i]
            : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];
        const name = this.#labels[i] ?? `Item ${i + 1}`;
        const pct = ((value / total) * 100).toFixed(1);

        ctx.fillStyle = color;
        ctx.fillRect(legendX, y - 6, 12, 12);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${name} (${pct}%)`, legendX + 18, y, legendWidth - 22);
      });
    }

    ctx.restore();
  }
}
