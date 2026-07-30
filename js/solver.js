/* solver.js - 符号求解 */
(function (global) {
  'use strict';

  function safeNerdamer(fn) {
    try { return fn(); } catch (e) { return null; }
  }

  // ---- 一元 ----
  function solveSingle(expr) {
    const out = { steps: [] };

    // 定义域粗略识别
    const domainNotes = [];
    if (/\/x\b|\/\(x/.test(expr)) domainNotes.push('分母含 x，注意分母不为零');
    if (/ln\(|log\(/.test(expr)) domainNotes.push('对数要求真数 > 0');
    if (/sqrt\(|\^\(1\/2\)/.test(expr)) domainNotes.push('偶次根号要求被开方数 ≥ 0');
    out.domain = domainNotes.length ? domainNotes.join('；') : '实数域 ℝ';

    // 一阶导
    const d1 = safeNerdamer(() => nerdamer('diff(' + expr + ', x)').toString());
    const d1Tex = safeNerdamer(() => nerdamer('diff(' + expr + ', x)').toTeX());
    out.derivative1 = d1;
    out.derivative1Tex = d1Tex;

    // 二阶导
    const d2 = safeNerdamer(() => nerdamer('diff(' + expr + ', x, 2)').toString());
    const d2Tex = safeNerdamer(() => nerdamer('diff(' + expr + ', x, 2)').toTeX());
    out.derivative2 = d2;
    out.derivative2Tex = d2Tex;

    // 不定积分
    const integ = safeNerdamer(() => nerdamer('integrate(' + expr + ', x)').toString());
    const integTex = safeNerdamer(() => nerdamer('integrate(' + expr + ', x)').toTeX());
    out.integral = integ;
    out.integralTex = integTex;

    // 零点：解 f(x) = 0
    const roots = safeNerdamer(() => {
      const sols = nerdamer.solve(expr, 'x');
      return sols ? sols.toString() : null;
    });
    out.roots = roots;

    // 极值点：解 f'(x) = 0
    let crit = null;
    if (d1) {
      crit = safeNerdamer(() => {
        const sols = nerdamer.solve(d1, 'x');
        return sols ? sols.toString() : null;
      });
    }
    out.critical = crit;

    // 极限
    const limAt0 = safeNerdamer(() => nerdamer('limit(' + expr + ', x, 0)').toString());
    const limAtInf = safeNerdamer(() => nerdamer('limit(' + expr + ', x, Infinity)').toString());
    out.limitAt0 = limAt0;
    out.limitAtInf = limAtInf;

    // 步骤
    out.steps.push({ title: '识别函数', desc: '给定 $f(x) = ' + math.parse(expr).toTex() + '$' });
    if (d1Tex) out.steps.push({ title: '一阶导数', desc: '$f\\prime(x) = ' + d1Tex + '$，表示切线斜率与瞬时变化率。' });
    if (crit) out.steps.push({ title: "求 $f'(x) = 0$", desc: '得临界点 $x = ' + crit + '$，进一步用二阶导判断极值类型。' });
    if (d2Tex) out.steps.push({ title: '二阶导数', desc: '$f\\prime\\prime(x) = ' + d2Tex + '$，用于凹凸性与极值判定。' });
    if (integTex) out.steps.push({ title: '不定积分', desc: '$\\int f(x)\\,dx = ' + integTex + ' + C$' });
    if (roots) out.steps.push({ title: '零点方程 $f(x) = 0$', desc: '$x = ' + roots + '$，即函数与 x 轴交点。' });

    return out;
  }

  // ---- 二元 ----
  function solveMulti(expr) {
    const out = { steps: [] };
    const fx = safeNerdamer(() => nerdamer('diff(' + expr + ', x)').toString());
    const fy = safeNerdamer(() => nerdamer('diff(' + expr + ', y)').toString());
    const fxx = safeNerdamer(() => nerdamer('diff(' + expr + ', x, 2)').toString());
    const fyy = safeNerdamer(() => nerdamer('diff(' + expr + ', y, 2)').toString());
    const fxy = safeNerdamer(() => nerdamer('diff(diff(' + expr + ', x), y)').toString());

    const fxTex = safeNerdamer(() => nerdamer('diff(' + expr + ', x)').toTeX());
    const fyTex = safeNerdamer(() => nerdamer('diff(' + expr + ', y)').toTeX());

    out.fx = fx; out.fy = fy; out.fxx = fxx; out.fyy = fyy; out.fxy = fxy;

    out.steps.push({ title: '目标函数', desc: '$f(x,y) = ' + math.parse(expr).toTex() + '$' });
    if (fxTex) out.steps.push({ title: '关于 x 的偏导', desc: '$f_x = \\dfrac{\\partial f}{\\partial x} = ' + fxTex + '$' });
    if (fyTex) out.steps.push({ title: '关于 y 的偏导', desc: '$f_y = \\dfrac{\\partial f}{\\partial y} = ' + fyTex + '$' });
    out.steps.push({
      title: '梯度向量',
      desc: '$\\nabla f = (f_x, f_y)$。梯度指向 $f$ 增长最快的方向，在极值点处 $\\nabla f = \\mathbf{0}$。'
    });
    if (fxx && fyy && fxy) {
      out.steps.push({
        title: 'Hessian 判别',
        desc: '$H = f_{xx} f_{yy} - f_{xy}^2$；$H > 0, f_{xx} > 0$ 极小；$H > 0, f_{xx} < 0$ 极大；$H < 0$ 鞍点。'
      });
    }
    return out;
  }

  // ---- 矩阵 ----
  function solveMatrix(M) {
    const out = { steps: [] };
    const A = math.matrix(M);
    out.dims = M.length + ' × ' + M[0].length;

    // 行列式
    let det = null;
    if (M.length === M[0].length) {
      try { det = math.det(A); } catch (e) { det = null; }
    }
    out.det = det;

    // 秩
    let rank = null;
    try { rank = numericRank(M); } catch (e) { rank = null; }
    out.rank = rank;

    // 逆
    let inv = null;
    if (det !== null && Math.abs(det) > 1e-10) {
      try { inv = math.inv(A).toArray(); } catch (e) { inv = null; }
    }
    out.inv = inv;

    // 特征值
    let eig = null;
    if (M.length === M[0].length) {
      try {
        const res = math.eigs(A);
        eig = {
          values: res.values.toArray ? res.values.toArray() : res.values,
          vectors: res.eigenvectors ? res.eigenvectors.map(v => ({
            value: v.value,
            vector: v.vector.toArray ? v.vector.toArray() : v.vector
          })) : null
        };
      } catch (e) { eig = null; }
    }
    out.eig = eig;

    // 步骤
    out.steps.push({ title: '识别矩阵', desc: '$A$ 是一个 $' + out.dims + '$ 的矩阵。' });
    if (det !== null) out.steps.push({ title: '行列式', desc: '$\\det A = ' + fmt(det) + '$，几何意义为列向量张成的平行体有向体积。' });
    if (rank !== null) out.steps.push({ title: '秩', desc: '$\\mathrm{rank}(A) = ' + rank + '$，等于列空间维数。' });
    if (rank !== null && M.length === M[0].length) {
      const nullity = M[0].length - rank;
      out.steps.push({ title: '零度（秩-零度定理）', desc: '$\\dim N(A) = n - \\mathrm{rank} = ' + nullity + '$' });
    }
    if (eig && eig.values) {
      const vals = Array.isArray(eig.values) ? eig.values.map(fmt).join(',\\ ') : fmt(eig.values);
      out.steps.push({ title: '特征值 $\\lambda$', desc: '解 $\\det(A - \\lambda I) = 0$，得 $\\lambda = ' + vals + '$' });
    }
    if (inv) out.steps.push({ title: '逆矩阵存在', desc: '$\\det A \\neq 0$，$A$ 可逆。$A^{-1}$ 可用增广消元或伴随矩阵得到。' });

    return out;
  }

  function numericRank(M) {
    // 简易高斯消元求秩
    const rows = M.length, cols = M[0].length;
    const A = M.map(r => r.slice());
    let r = 0;
    const eps = 1e-9;
    for (let c = 0; c < cols && r < rows; c++) {
      let pivot = r;
      for (let i = r + 1; i < rows; i++) {
        if (Math.abs(A[i][c]) > Math.abs(A[pivot][c])) pivot = i;
      }
      if (Math.abs(A[pivot][c]) < eps) continue;
      [A[r], A[pivot]] = [A[pivot], A[r]];
      for (let i = r + 1; i < rows; i++) {
        const factor = A[i][c] / A[r][c];
        for (let j = c; j < cols; j++) A[i][j] -= factor * A[r][j];
      }
      r++;
    }
    return r;
  }

  function fmt(v) {
    if (typeof v === 'number') return Math.abs(v) < 1e-10 ? '0' : (+v.toFixed(4)).toString();
    if (v && v.re !== undefined) {
      return fmt(v.re) + (v.im >= 0 ? '+' : '') + fmt(v.im) + 'i';
    }
    return String(v);
  }

  global.MathLensSolver = { solveSingle, solveMulti, solveMatrix, fmt };
})(window);
