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
  #axisPadding = 58;
  #yScale;
  #chartType;
  #data;
  #labels;
  #barColors;
  #showGrid;
  #hitTargets = [];
  #hoveredIndex = -1;
  #pointerPos = null;
  #onMouseMove;
  #onMouseLeave;

  constructor(canvas, options = {}) {
    if (!canvas || typeof canvas.getContext !== 'function') {
      throw new Error('Plt requires a valid HTMLCanvasElement.');
    }

    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#configureCanvas();
    this.#applyOptions(options);
    this.#bindEvents();
    this.#render();
  }

  #configureCanvas() {
    const parent = this.#canvas.parentElement;
    const logicalWidth = Math.max(
      280,
      (parent?.clientWidth || this.#canvas.width || 640) - 20
    );
    const logicalHeight = Math.max(
      240,
      (parent?.clientHeight || this.#canvas.height || 420) - 20
    );
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.#canvas.width = Math.round(logicalWidth * dpr);
    this.#canvas.height = Math.round(logicalHeight * dpr);
    this.#canvas.style.width = `${logicalWidth}px`;
    this.#canvas.style.height = `${logicalHeight}px`;

    this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#width = logicalWidth;
    this.#height = logicalHeight;
  }

  #applyOptions(options = {}) {
    const rawType = String(options.type || 'bar').toLowerCase();
    this.#chartType =
      rawType === 'horizontal-bar' || rawType === 'hbar' ? 'hbar' : rawType;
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
  }

  #bindEvents() {
    this.#onMouseMove = (event) => {
      const rect = this.#canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      this.#pointerPos = { x, y };

      const nextHover = this.#findHitTarget(x, y);
      if (nextHover !== this.#hoveredIndex || nextHover !== -1) {
        this.#hoveredIndex = nextHover;
        this.#render();
      }
    };

    this.#onMouseLeave = () => {
      this.#hoveredIndex = -1;
      this.#pointerPos = null;
      this.#render();
    };

    this.#canvas.addEventListener('mousemove', this.#onMouseMove);
    this.#canvas.addEventListener('mouseleave', this.#onMouseLeave);
  }

  #findHitTarget(x, y) {
    for (let i = this.#hitTargets.length - 1; i >= 0; i--) {
      const target = this.#hitTargets[i];
      if (target.kind === 'rect') {
        if (
          x >= target.x &&
          x <= target.x + target.w &&
          y >= target.y &&
          y <= target.y + target.h
        ) {
          return i;
        }
      } else if (target.kind === 'point') {
        const dx = x - target.cx;
        const dy = y - target.cy;
        if (dx * dx + dy * dy <= target.r * target.r) {
          return i;
        }
      } else if (target.kind === 'wedge') {
        const dx = x - target.cx;
        const dy = y - target.cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= target.radius) {
          let angle = Math.atan2(dy, dx);
          while (angle < target.startAngle) angle += Math.PI * 2;
          while (angle > target.startAngle + Math.PI * 2) angle -= Math.PI * 2;
          if (angle >= target.startAngle && angle <= target.endAngle) {
            return i;
          }
        }
      }
    }
    return -1;
  }

  update(nextOptions) {
    this.#configureCanvas();
    this.#applyOptions(nextOptions);
    this.#hoveredIndex = -1;
    this.#render();
  }

  destroy() {
    this.#canvas.removeEventListener('mousemove', this.#onMouseMove);
    this.#canvas.removeEventListener('mouseleave', this.#onMouseLeave);
  }

  #render() {
    const ctx = this.#ctx;
    this.#hitTargets = [];

    ctx.clearRect(0, 0, this.#width, this.#height);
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

    switch (this.#chartType) {
      case 'pie':
        this.#drawPieChart();
        break;
      case 'line':
        this.#drawLineOrScatterChart({ connectLines: true });
        break;
      case 'scatter':
        this.#drawLineOrScatterChart({ connectLines: false });
        break;
      case 'hbar':
        this.#drawHorizontalBarChart();
        break;
      case 'bar':
      default:
        this.#drawVerticalBarChart();
        break;
    }

    if (this.#hoveredIndex !== -1 && this.#pointerPos) {
      this.#drawTooltip(this.#hitTargets[this.#hoveredIndex], this.#pointerPos);
    }
  }

  #getCartesianMetrics() {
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

  #drawVerticalGridAndAxes(m) {
    const ctx = this.#ctx;
    ctx.save();

    if (this.#showGrid) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      for (let i = 1; i <= m.ySegments; i++) {
        const y = m.plotBottom - (i / m.ySegments) * m.plotHeight;
        ctx.beginPath();
        ctx.moveTo(m.plotLeft, y);
        ctx.lineTo(m.plotRight, y);
        ctx.stroke();
      }

      for (let i = 1; i < m.xCount; i++) {
        const x = m.plotLeft + i * m.xStep;
        ctx.beginPath();
        ctx.moveTo(x, m.plotTop);
        ctx.lineTo(x, m.plotBottom);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Axes
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(m.plotLeft, m.plotTop);
    ctx.lineTo(m.plotLeft, m.plotBottom);
    ctx.lineTo(m.plotRight, m.plotBottom);
    ctx.stroke();

    // Y-axis ticks & labels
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

    // X-axis labels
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

  #drawVerticalBarChart() {
    const m = this.#getCartesianMetrics();
    this.#drawVerticalGridAndAxes(m);

    const ctx = this.#ctx;
    const gap = Math.max(6, Math.min(18, m.xStep * 0.2));
    const barWidth = Math.max(8, m.xStep - gap);

    ctx.save();
    for (let i = 0; i < m.xCount; i++) {
      const value = Math.max(0, this.#data[i]);
      const barHeight = (value / m.yMaxPlotted) * m.plotHeight;
      const x = m.plotLeft + i * m.xStep + gap / 2;
      const y = m.plotBottom - barHeight;
      const isHovered = i === this.#hoveredIndex;

      const color =
        this.#barColors && this.#barColors[i]
          ? this.#barColors[i]
          : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];

      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.strokeStyle = isHovered ? '#ffffff' : 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = isHovered ? 2 : 1;
      ctx.strokeRect(x, y, barWidth, barHeight);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        String(this.#data[i]),
        x + barWidth / 2,
        Math.max(m.plotTop + 12, y - 4)
      );

      this.#hitTargets.push({
        kind: 'rect',
        x,
        y,
        w: barWidth,
        h: barHeight,
        label: this.#labels[i] ?? `#${i + 1}`,
        value: this.#data[i],
        color,
      });
    }
    ctx.restore();
  }

  #drawHorizontalBarChart() {
    const labelColWidth = 84;
    const plotLeft = this.#axisPadding + labelColWidth;
    const plotRight = this.#width - this.#paddingRight - 16;
    const plotTop = this.#paddingTop;
    const plotBottom = this.#height - 28;

    const plotWidth = Math.max(60, plotRight - plotLeft);
    const plotHeight = Math.max(60, plotBottom - plotTop);

    const maxVal = Math.max(0, ...this.#data);
    const xSegments = Math.max(
      1,
      Math.ceil((maxVal || this.#yScale) / this.#yScale)
    );
    const xMaxPlotted = xSegments * this.#yScale;
    const rowCount = this.#data.length;
    const rowStep = plotHeight / rowCount;
    const gap = Math.max(6, Math.min(16, rowStep * 0.22));
    const barHeight = Math.max(10, rowStep - gap);

    const ctx = this.#ctx;
    ctx.save();

    if (this.#showGrid) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (let i = 1; i <= xSegments; i++) {
        const gx = plotLeft + (i / xSegments) * plotWidth;
        ctx.beginPath();
        ctx.moveTo(gx, plotTop);
        ctx.lineTo(gx, plotBottom);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Axes
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plotLeft, plotTop);
    ctx.lineTo(plotLeft, plotBottom);
    ctx.lineTo(plotRight, plotBottom);
    ctx.stroke();

    // Horizontal scale ticks
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i <= xSegments; i++) {
      const val = i * this.#yScale;
      const gx = plotLeft + (val / xMaxPlotted) * plotWidth;
      ctx.fillText(String(val), gx, plotBottom + 6);
    }

    for (let i = 0; i < rowCount; i++) {
      const label = this.#labels[i] ?? `#${i + 1}`;
      const value = Math.max(0, this.#data[i]);
      const barWidth = (value / xMaxPlotted) * plotWidth;
      const y = plotTop + i * rowStep + gap / 2;
      const isHovered = i === this.#hoveredIndex;

      const color =
        this.#barColors && this.#barColors[i]
          ? this.#barColors[i]
          : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];

      // Row label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(label),
        plotLeft - 10,
        y + barHeight / 2,
        labelColWidth - 4
      );

      // Bar
      ctx.fillStyle = color;
      ctx.fillRect(plotLeft, y, barWidth, barHeight);

      ctx.strokeStyle = isHovered ? '#ffffff' : 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = isHovered ? 2 : 1;
      ctx.strokeRect(plotLeft, y, barWidth, barHeight);

      // Value at end of bar
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(this.#data[i]),
        plotLeft + barWidth + 6,
        y + barHeight / 2
      );

      this.#hitTargets.push({
        kind: 'rect',
        x: plotLeft,
        y,
        w: barWidth,
        h: barHeight,
        label,
        value: this.#data[i],
        color,
      });
    }

    ctx.restore();
  }

  #drawLineOrScatterChart({ connectLines }) {
    const m = this.#getCartesianMetrics();
    this.#drawVerticalGridAndAxes(m);

    const ctx = this.#ctx;
    const points = this.#data.map((value, i) => {
      const clamped = Math.max(0, value);
      const px =
        m.xCount === 1
          ? m.plotLeft + m.plotWidth / 2
          : m.plotLeft + ((i + 0.5) / m.xCount) * m.plotWidth;
      const py = m.plotBottom - (clamped / m.yMaxPlotted) * m.plotHeight;
      return {
        px,
        py,
        label: this.#labels[i] ?? `#${i + 1}`,
        value,
        color:
          this.#barColors && this.#barColors[i]
            ? this.#barColors[i]
            : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length],
      };
    });

    ctx.save();

    if (connectLines && points.length > 1) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      });
      ctx.stroke();
    }

    points.forEach((pt, idx) => {
      const isHovered = idx === this.#hoveredIndex;
      const radius = isHovered ? 7 : 5;

      ctx.beginPath();
      ctx.arc(pt.px, pt.py, radius, 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.lineWidth = isHovered ? 2.5 : 1.5;
      ctx.strokeStyle = isHovered ? '#ffffff' : '#0b1220';
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        String(pt.value),
        pt.px,
        Math.max(m.plotTop + 12, pt.py - 8)
      );

      this.#hitTargets.push({
        kind: 'point',
        cx: pt.px,
        cy: pt.py,
        r: Math.max(10, radius + 4),
        label: pt.label,
        value: pt.value,
        color: pt.color,
      });
    });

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

    const legendWidth = this.#width >= 520 ? 156 : 0;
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
      const isHovered = i === this.#hoveredIndex;
      const color =
        this.#barColors && this.#barColors[i]
          ? this.#barColors[i]
          : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];

      const midAngle = currentAngle + sliceAngle / 2;
      const offsetDist = isHovered ? 6 : 0;
      const drawCx = cx + Math.cos(midAngle) * offsetDist;
      const drawCy = cy + Math.sin(midAngle) * offsetDist;

      ctx.beginPath();
      ctx.moveTo(drawCx, drawCy);
      ctx.arc(drawCx, drawCy, radius, currentAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      ctx.strokeStyle = isHovered ? '#ffffff' : '#0b1220';
      ctx.lineWidth = isHovered ? 2.5 : 2;
      ctx.stroke();

      const pctExact = (value / total) * 100;
      const pctRound = Math.round(pctExact);
      if (pctRound >= 7) {
        const labelRadius = radius * 0.62;
        const lx = drawCx + Math.cos(midAngle) * labelRadius;
        const ly = drawCy + Math.sin(midAngle) * labelRadius;

        ctx.fillStyle = '#070b12';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${pctRound}%`, lx, ly);
      }

      this.#hitTargets.push({
        kind: 'wedge',
        cx,
        cy,
        radius,
        startAngle: currentAngle,
        endAngle,
        label: this.#labels[i] ?? `Item ${i + 1}`,
        value: this.#data[i],
        share: `${pctExact.toFixed(1)}%`,
        color,
      });

      currentAngle = endAngle;
    });

    if (legendWidth > 0) {
      const legendX = this.#width - legendWidth;
      const startY = Math.max(24, cy - (positiveData.length * 24) / 2);

      positiveData.forEach((value, i) => {
        const y = startY + i * 24;
        const isHovered = i === this.#hoveredIndex;
        const color =
          this.#barColors && this.#barColors[i]
            ? this.#barColors[i]
            : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length];
        const name = this.#labels[i] ?? `Item ${i + 1}`;
        const pct = ((value / total) * 100).toFixed(1);

        ctx.fillStyle = color;
        ctx.fillRect(legendX, y - 6, 12, 12);

        ctx.fillStyle = isHovered ? '#22d3ee' : '#e2e8f0';
        ctx.font = isHovered ? 'bold 12px monospace' : '12px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${name} (${pct}%)`, legendX + 18, y, legendWidth - 22);
      });
    }

    ctx.restore();
  }

  #drawTooltip(target, pointer) {
    if (!target) return;
    const ctx = this.#ctx;
    const lines = [
      `${target.label}: ${target.value}`,
      ...(target.share ? [`Share: ${target.share}`] : []),
    ];

    ctx.save();
    ctx.font = '12px monospace';
    const maxTextWidth = Math.max(
      ...lines.map((l) => ctx.measureText(l).width)
    );
    const boxW = maxTextWidth + 20;
    const boxH = lines.length * 18 + 12;

    let boxX = pointer.x + 14;
    let boxY = pointer.y - boxH - 10;

    if (boxX + boxW > this.#width - 8) {
      boxX = pointer.x - boxW - 14;
    }
    if (boxY < 8) {
      boxY = pointer.y + 14;
    }

    ctx.fillStyle = 'rgba(5, 8, 15, 0.94)';
    ctx.strokeStyle = target.color || '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((line, idx) => {
      ctx.fillText(line, boxX + 10, boxY + 6 + idx * 18);
    });
    ctx.restore();
  }
}
