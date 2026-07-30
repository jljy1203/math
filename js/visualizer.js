/* visualizer.js - 使用 Plotly 绘制 2D/3D 图形 */
(function (global) {
  'use strict';

  const PLOT_COLORS = {
    curve: '#7aa8ff',
    curve2: '#a878ff',
    curve3: '#46e0d5',
    bg: 'rgba(5,6,13,0)',
    grid: 'rgba(140,170,255,0.12)',
    zero: 'rgba(140,170,255,0.35)',
    text: '#b8c1e0'
  };

  const commonLayout = {
    paper_bgcolor: PLOT_COLORS.bg,
    plot_bgcolor: PLOT_COLORS.bg,
    font: { family: 'JetBrains Mono, Consolas, monospace', color: PLOT_COLORS.text, size: 11 },
    margin: { l: 40, r: 20, t: 30, b: 40 },
    showlegend: true,
    legend: { bgcolor: 'rgba(5,6,13,0.4)', bordercolor: 'rgba(140,170,255,0.15)', borderwidth: 1, font: { color: PLOT_COLORS.text } }
  };

  function makeRange(min, max, n) {
    const arr = new Array(n);
    const step = (max - min) / (n - 1);
    for (let i = 0; i < n; i++) arr[i] = min + i * step;
    return arr;
  }

  function safeEval(fn, x) {
    try {
      const v = fn(x);
      if (!Number.isFinite(v)) return null;
      if (Math.abs(v) > 1e6) return null;
      return v;
    } catch (e) { return null; }
  }

  // ---- 一元 ----
  function plotSingle(container, exprStr, xmin, xmax, solveResult) {
    const compiled = math.compile(exprStr);
    const evalFn = x => compiled.evaluate({ x: x });

    const xs = makeRange(xmin, xmax, 400);
    const ys = xs.map(x => safeEval(evalFn, x));

    const traces = [{
      x: xs, y: ys,
      mode: 'lines',
      name: 'f(x)',
      line: { color: PLOT_COLORS.curve, width: 3 },
      hovertemplate: 'x=%{x:.3f}<br>f(x)=%{y:.3f}<extra></extra>'
    }];

    // 一阶导曲线
    if (solveResult && solveResult.derivative1) {
      try {
        const d1 = math.compile(solveResult.derivative1);
        const ys2 = xs.map(x => safeEval(v => d1.evaluate({ x: v }), x));
        traces.push({
          x: xs, y: ys2, mode: 'lines',
          name: "f'(x)",
          line: { color: PLOT_COLORS.curve2, width: 1.5, dash: 'dash' },
          opacity: 0.75
        });
      } catch (e) {}
    }

    // 零点
    if (solveResult && solveResult.roots) {
      const rootStrs = solveResult.roots.replace(/[\[\]]/g, '').split(',');
      const rx = [], ry = [];
      for (const s of rootStrs) {
        const t = safeNerdamerNumeric(s);
        if (t !== null && t >= xmin && t <= xmax) { rx.push(t); ry.push(0); }
      }
      if (rx.length) {
        traces.push({
          x: rx, y: ry, mode: 'markers',
          name: '零点',
          marker: { color: PLOT_COLORS.curve3, size: 10, line: { color: '#fff', width: 1.5 }, symbol: 'circle' }
        });
      }
    }

    // 临界点
    if (solveResult && solveResult.critical) {
      const critStrs = solveResult.critical.replace(/[\[\]]/g, '').split(',');
      const cx = [], cy = [];
      for (const s of critStrs) {
        const t = safeNerdamerNumeric(s);
        if (t !== null && t >= xmin && t <= xmax) {
          const yv = safeEval(evalFn, t);
          if (yv !== null) { cx.push(t); cy.push(yv); }
        }
      }
      if (cx.length) {
        traces.push({
          x: cx, y: cy, mode: 'markers',
          name: '极值点',
          marker: { color: '#ffb457', size: 12, symbol: 'diamond', line: { color: '#fff', width: 1.5 } }
        });
      }
    }

    const layout = Object.assign({}, commonLayout, {
      xaxis: {
        title: 'x', gridcolor: PLOT_COLORS.grid, zerolinecolor: PLOT_COLORS.zero,
        color: PLOT_COLORS.text, showline: false
      },
      yaxis: {
        title: 'y', gridcolor: PLOT_COLORS.grid, zerolinecolor: PLOT_COLORS.zero,
        color: PLOT_COLORS.text, showline: false
      },
      hoverlabel: { bgcolor: 'rgba(18,22,41,0.95)', bordercolor: 'rgba(122,168,255,0.4)', font: { color: '#fff' } }
    });

    Plotly.newPlot(container, traces, layout, { displayModeBar: false, responsive: true });
  }

  function safeNerdamerNumeric(s) {
    try {
      const v = parseFloat(nerdamer(s).evaluate().text('decimal'));
      return Number.isFinite(v) ? v : null;
    } catch (e) { return null; }
  }

  // ---- 二元 3D ----
  function plotMulti(container, exprStr, xmin, xmax, ymin, ymax) {
    const compiled = math.compile(exprStr);
    const n = 60;
    const xs = makeRange(xmin, xmax, n);
    const ys = makeRange(ymin, ymax, n);
    const z = [];
    for (let j = 0; j < n; j++) {
      const row = [];
      for (let i = 0; i < n; i++) {
        let v;
        try { v = compiled.evaluate({ x: xs[i], y: ys[j] }); } catch (e) { v = null; }
        row.push(Number.isFinite(v) ? v : null);
      }
      z.push(row);
    }

    const traces = [{
      type: 'surface',
      x: xs, y: ys, z: z,
      colorscale: [
        [0, '#1a2a5c'],
        [0.25, '#4a72d8'],
        [0.5, '#7aa8ff'],
        [0.75, '#c8a8ff'],
        [1, '#ffe0f0']
      ],
      contours: {
        z: { show: true, usecolormap: true, highlightcolor: '#ffffff', project: { z: true } }
      },
      showscale: false,
      opacity: 0.95,
      hovertemplate: 'x=%{x:.2f}<br>y=%{y:.2f}<br>f=%{z:.3f}<extra></extra>'
    }];

    const layout = Object.assign({}, commonLayout, {
      scene: {
        xaxis: { title: 'x', gridcolor: PLOT_COLORS.grid, zerolinecolor: PLOT_COLORS.zero, backgroundcolor: 'rgba(5,6,13,0)', color: PLOT_COLORS.text, showbackground: false },
        yaxis: { title: 'y', gridcolor: PLOT_COLORS.grid, zerolinecolor: PLOT_COLORS.zero, backgroundcolor: 'rgba(5,6,13,0)', color: PLOT_COLORS.text, showbackground: false },
        zaxis: { title: 'f(x,y)', gridcolor: PLOT_COLORS.grid, zerolinecolor: PLOT_COLORS.zero, backgroundcolor: 'rgba(5,6,13,0)', color: PLOT_COLORS.text, showbackground: false },
        bgcolor: 'rgba(5,6,13,0)',
        camera: { eye: { x: 1.6, y: 1.4, z: 0.9 } }
      },
      showlegend: false
    });

    Plotly.newPlot(container, traces, layout, { displayModeBar: false, responsive: true });
  }

  // ---- 矩阵可视化 ----
  function plotMatrix(container, M, solveResult) {
    const rows = M.length, cols = M[0].length;

    // 热力图显示矩阵值
    const heatmap = {
      type: 'heatmap',
      z: M.slice().reverse(),
      colorscale: [
        [0, '#1a2a5c'],
        [0.5, '#0a0c18'],
        [1, '#a878ff']
      ],
      showscale: true,
      colorbar: { thickness: 10, len: 0.6, tickfont: { color: PLOT_COLORS.text } },
      hovertemplate: 'A[%{y},%{x}] = %{z}<extra></extra>',
      xaxis: 'x', yaxis: 'y'
    };

    const traces = [heatmap];

    // 若矩阵为 2x2 或 3x3，加入向量可视化（列向量）
    if (cols === 2 && rows === 2) {
      // 二维列向量场
    }

    // 特征向量（仅显示 2/3 维）
    if (solveResult && solveResult.eig && solveResult.eig.vectors) {
      // 在标注里显示
    }

    const layout = Object.assign({}, commonLayout, {
      title: {
        text: rows + '×' + cols + '  矩阵热力可视化',
        font: { color: PLOT_COLORS.text, size: 13 }
      },
      xaxis: {
        title: '列 j', tickmode: 'array',
        tickvals: Array.from({ length: cols }, (_, i) => i),
        ticktext: Array.from({ length: cols }, (_, i) => 'c' + (i + 1)),
        color: PLOT_COLORS.text, gridcolor: PLOT_COLORS.grid, showgrid: false
      },
      yaxis: {
        title: '行 i', tickmode: 'array',
        tickvals: Array.from({ length: rows }, (_, i) => i),
        ticktext: Array.from({ length: rows }, (_, i) => 'r' + (rows - i)),
        color: PLOT_COLORS.text, gridcolor: PLOT_COLORS.grid, showgrid: false
      },
      showlegend: false
    });

    Plotly.newPlot(container, traces, layout, { displayModeBar: false, responsive: true });
  }

  global.MathLensViz = { plotSingle, plotMulti, plotMatrix };
})(window);
