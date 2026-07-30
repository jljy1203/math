/* app.js - MathLens 交互总调度 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ---------- 粒子背景 ----------
  function initBgCanvas() {
    const canvas = $('#bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const DPR = window.devicePixelRatio || 1;
    let W = 0, H = 0, particles = [];

    function resize() {
      W = canvas.clientWidth = window.innerWidth;
      H = canvas.clientHeight = window.innerHeight;
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function makeParticles() {
      const n = Math.min(90, Math.floor(W * H / 22000));
      particles = new Array(n).fill(0).map(() => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        r: Math.random() * 1.4 + 0.3,
        a: Math.random() * 0.5 + 0.2
      }));
    }
    function step() {
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = W; else if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; else if (p.y > H) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(140,170,255,' + p.a + ')';
        ctx.fill();
      }
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 12000) {
            ctx.strokeStyle = 'rgba(122,168,255,' + (0.12 * (1 - d2 / 12000)) + ')';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(step);
    }
    resize(); makeParticles();
    window.addEventListener('resize', () => { resize(); makeParticles(); });
    step();
  }

  function typeset(el) {
    if (window.MathJax && MathJax.typesetPromise) {
      MathJax.typesetPromise(el ? [el] : undefined).catch(() => {});
    }
  }

  // ---------- DOM ----------
  const modeBtns = $$('#modeSwitch button');
  const inputBlocks = $$('.input-block');
  const multiOnly = $$('.range-row.multi-only');
  const chips = $$('.chip');
  const tabBtns = $$('.tab-btn');
  const tabPanes = $$('.tab-pane');
  const runBtn = $('#runBtn');
  const vizStatus = $('#vizStatus');
  const plotBox = $('#plot');
  const latexDisplay = $('#latexDisplay');
  const conceptsPane = $('#conceptsPane');
  const solvePane = $('#solvePane');
  const stepsPane = $('#stepsPane');
  const inputSingle = $('#input-single');
  const inputMulti = $('#input-multi');
  const inputMatrix = $('#input-matrix');
  const xmin = $('#xmin');
  const xmax = $('#xmax');
  const ymin = $('#ymin');
  const ymax = $('#ymax');

  let currentMode = 'single';

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentMode = btn.dataset.mode || 'single';
      inputBlocks.forEach(b => {
        if (b.dataset.panel === currentMode) b.classList.remove('hidden');
        else b.classList.add('hidden');
      });
      multiOnly.forEach(r => r.classList.toggle('hidden', currentMode !== 'multi'));
      resetPanes();
    });
  });

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const target = chip.dataset.fill;
      const value = chip.dataset.value || '';
      if (target === 'single') inputSingle.value = value;
      else if (target === 'multi') inputMulti.value = value;
      else if (target === 'matrix') inputMatrix.value = value;
    });
  });

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      tabBtns.forEach(b => b.classList.toggle('active', b === btn));
      tabPanes.forEach(p => p.classList.toggle('active', p.dataset.tab === tab));
    });
  });

  function resetPanes() {
    conceptsPane.innerHTML = '<div class="hint">点击「解析并可视化」开始</div>';
    solvePane.innerHTML = '<div class="hint">等待解析…</div>';
    stepsPane.innerHTML = '<div class="hint">等待解析…</div>';
    latexDisplay.innerHTML = '';
  }

  function setStatus(text, cls) {
    vizStatus.textContent = text;
    vizStatus.classList.remove('running', 'done', 'error');
    if (cls) vizStatus.classList.add(cls);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderConcepts(list) {
    if (!list || !list.length) {
      conceptsPane.innerHTML = '<div class="hint">未匹配到知识点</div>';
      return;
    }
    conceptsPane.innerHTML = list.map(item => (
      '<div class="concept-card">' +
        '<div class="concept-title">' +
          '<span>' + escapeHtml(item.title) + '</span>' +
          '<span class="concept-tag">' + escapeHtml(item.tag) + '</span>' +
        '</div>' +
        '<div class="concept-desc">' + item.desc + '</div>' +
        (item.formula ? '<div class="concept-formula">' + item.formula + '</div>' : '') +
      '</div>'
    )).join('');
    typeset(conceptsPane);
  }

  function renderSolve(data, mode) {
    const blocks = [];
    const add = (label, value, big) => {
      if (value === undefined || value === null || value === '') return;
      blocks.push(
        '<div class="result-block">' +
          '<div class="result-label">' + escapeHtml(label) + '</div>' +
          '<div class="result-value' + (big ? ' big' : '') + '">' + value + '</div>' +
        '</div>'
      );
    };

    if (mode === 'single') {
      add('定义域', escapeHtml(data.domain || ''));
      if (data.derivative1Tex) add("一阶导数 f'(x)", '\\(' + data.derivative1Tex + '\\)', true);
      if (data.derivative2Tex) add("二阶导数 f''(x)", '\\(' + data.derivative2Tex + '\\)', true);
      if (data.integralTex) add('不定积分 ∫f(x)dx', '\\(' + data.integralTex + ' + C\\)', true);
      if (data.roots) add('零点 f(x)=0', escapeHtml(data.roots));
      if (data.critical) add("临界点 f'(x)=0", escapeHtml(data.critical));
      if (data.limitAt0) add('lim x→0', escapeHtml(data.limitAt0));
      if (data.limitAtInf) add('lim x→∞', escapeHtml(data.limitAtInf));
    } else if (mode === 'multi') {
      if (data.fx) add('∂f/∂x', escapeHtml(data.fx));
      if (data.fy) add('∂f/∂y', escapeHtml(data.fy));
      if (data.fxx) add('∂²f/∂x²', escapeHtml(data.fxx));
      if (data.fyy) add('∂²f/∂y²', escapeHtml(data.fyy));
      if (data.fxy) add('∂²f/∂x∂y', escapeHtml(data.fxy));
    } else if (mode === 'matrix') {
      add('维度', escapeHtml(data.dims || ''));
      if (data.det !== null && data.det !== undefined) add('行列式 det(A)', escapeHtml(MathLensSolver.fmt(data.det)));
      if (data.rank !== null && data.rank !== undefined) add('秩 rank(A)', String(data.rank));
      if (data.eig && data.eig.values) {
        const vals = Array.isArray(data.eig.values) ? data.eig.values : [data.eig.values];
        add('特征值 λ', vals.map(v => MathLensSolver.fmt(v)).join(',&nbsp;&nbsp;'));
      }
      add('可逆性', (data.det !== null && Math.abs(data.det) > 1e-10) ? '可逆' : '不可逆 / 奇异');
      if (data.inv) {
        const invStr = data.inv.map(r => r.map(v => MathLensSolver.fmt(v)).join(', ')).join(' ; ');
        add('A⁻¹', escapeHtml(invStr));
      }
    }

    solvePane.innerHTML = blocks.join('') || '<div class="hint">无求解数据</div>';
    typeset(solvePane);
  }

  function renderSteps(steps) {
    if (!steps || !steps.length) {
      stepsPane.innerHTML = '<div class="hint">无推导步骤</div>';
      return;
    }
    stepsPane.innerHTML = steps.map((s, i) => (
      '<div class="step-item">' +
        '<div class="step-num">' + (i + 1) + '</div>' +
        '<div class="step-body">' +
          '<div class="step-title">' + escapeHtml(s.title || '') + '</div>' +
          '<div class="step-desc">' + (s.desc || '') + '</div>' +
        '</div>' +
      '</div>'
    )).join('');
    typeset(stepsPane);
  }

  function readRange() {
    return {
      xMin: Number(xmin.value),
      xMax: Number(xmax.value),
      yMin: Number(ymin.value),
      yMax: Number(ymax.value)
    };
  }

  runBtn.addEventListener('click', () => {
    if (runBtn.classList.contains('running')) return;
    runBtn.classList.add('running');
    setStatus('解析中…', 'running');
    latexDisplay.innerHTML = '';

    try {
      const { xMin, xMax, yMin, yMax } = readRange();

      if (currentMode === 'single') {
        const expr = inputSingle.value.trim();
        const parseRes = MathLensParser.parseSingle(expr);
        latexDisplay.innerHTML = '\\(f(x) = ' + parseRes.tex + '\\)';
        const concepts = MathLensParser.detectSingle(expr);
        const solveRes = MathLensSolver.solveSingle(expr);
        renderConcepts(concepts);
        renderSolve(solveRes, 'single');
        renderSteps(solveRes.steps);
        MathLensViz.plotSingle(plotBox, expr, xMin, xMax, solveRes);
      } else if (currentMode === 'multi') {
        const expr = inputMulti.value.trim();
        const parseRes = MathLensParser.parseMulti(expr);
        latexDisplay.innerHTML = '\\(f(x,y) = ' + parseRes.tex + '\\)';
        const concepts = MathLensParser.detectMulti(expr);
        const solveRes = MathLensSolver.solveMulti(expr);
        renderConcepts(concepts);
        renderSolve(solveRes, 'multi');
        renderSteps(solveRes.steps);
        MathLensViz.plotMulti(plotBox, expr, xMin, xMax, yMin, yMax);
      } else if (currentMode === 'matrix') {
        const matStr = inputMatrix.value.trim();
        const parseRes = MathLensParser.parseMatrix(matStr);
        latexDisplay.innerHTML = '\\(' + parseRes.tex + '\\)';
        const concepts = MathLensParser.detectMatrix(parseRes.matrix);
        const solveRes = MathLensSolver.solveMatrix(parseRes.matrix);
        renderConcepts(concepts);
        renderSolve(solveRes, 'matrix');
        renderSteps(solveRes.steps);
        MathLensViz.plotMatrix(plotBox, parseRes.matrix, solveRes);
      }

      typeset(latexDisplay);
      setStatus('渲染完成', 'done');
    } catch (err) {
      console.error(err);
      setStatus('执行失败', 'error');
      alert('错误：' + (err && err.message ? err.message : err));
    } finally {
      runBtn.classList.remove('running');
    }
  });

  initBgCanvas();
  resetPanes();
})();