/* parser.js - 表达式解析 & 知识点识别 */
(function (global) {
  'use strict';

  // ---- 知识点数据库 ----
  const CONCEPTS = {
    polynomial: {
      title: '多项式函数',
      tag: 'ALGEBRA',
      desc: '有限项  a_n·x^n 求和构成的函数。在整个实数轴上连续可导，是高等数学中最基础的研究对象。',
      formula: '$P(x) = a_n x^n + a_{n-1} x^{n-1} + \\cdots + a_1 x + a_0$'
    },
    trig: {
      title: '三角函数',
      tag: 'TRIG',
      desc: '周期函数（sin、cos 周期为 2π；tan 周期为 π）。是傅里叶分析的基础，在振动、波动问题中大量出现。',
      formula: '$\\sin^2 x + \\cos^2 x = 1$'
    },
    exp: {
      title: '指数函数',
      tag: 'EXP',
      desc: '$e^x$ 的导数等于自身，是微分方程解的核心组件。以 $e$ 为底称自然指数。',
      formula: '$\\frac{d}{dx} e^x = e^x$'
    },
    log: {
      title: '对数函数',
      tag: 'LOG',
      desc: '指数函数的反函数。$\\ln x$ 的导数为 $1/x$，是积分中处理有理函数的关键。',
      formula: '$\\frac{d}{dx} \\ln x = \\frac{1}{x}, \\quad x > 0$'
    },
    rational: {
      title: '有理函数',
      tag: 'RATIONAL',
      desc: '两个多项式相除。可能存在垂直渐近线（分母零点）与水平渐近线（$x \\to \\infty$ 极限）。',
      formula: '$f(x) = \\frac{P(x)}{Q(x)}$'
    },
    limit: {
      title: '极限与连续',
      tag: 'LIMIT',
      desc: '$\\lim_{x \\to x_0} f(x) = L$ 描述函数在某点附近的趋近行为。连续要求 $\\lim = f(x_0)$。',
      formula: '$\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$'
    },
    derivative: {
      title: '导数与微分',
      tag: 'CALCULUS',
      desc: '导数刻画瞬时变化率，几何意义为切线斜率。可导必连续，反之不成立。',
      formula: "$f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$"
    },
    integral: {
      title: '不定积分',
      tag: 'CALCULUS',
      desc: '求原函数（反导数），结果加任意常数 $C$。定积分借由牛顿-莱布尼茨公式与不定积分相连。',
      formula: '$\\int f(x)\\,dx = F(x) + C, \\quad F\\prime = f$'
    },
    extremum: {
      title: '极值与单调性',
      tag: 'ANALYSIS',
      desc: "由 $f'(x)=0$ 得临界点；结合 $f''$ 判断极大/极小：$f'' > 0$ 极小，$f'' < 0$ 极大。",
      formula: "$f'(x_0)=0,\\ f''(x_0) > 0 \\Rightarrow$ 极小值"
    },
    partial: {
      title: '偏导数',
      tag: 'MULTIVAR',
      desc: '多元函数对某一变量求导，其它变量视为常数。反映沿坐标轴方向的变化率。',
      formula: '$\\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y}$'
    },
    gradient: {
      title: '梯度',
      tag: 'MULTIVAR',
      desc: '偏导构成的向量场，指向函数值增长最快的方向，模长为最大方向导数。',
      formula: '$\\nabla f = \\left(\\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y}\\right)$'
    },
    saddle: {
      title: '鞍点',
      tag: 'MULTIVAR',
      desc: '梯度为零但既非极大也非极小的点，海森矩阵行列式为负。二元函数中形如 $x^2 - y^2$。',
      formula: '$H = f_{xx}f_{yy} - f_{xy}^2 < 0$'
    },
    matrix: {
      title: '矩阵与线性映射',
      tag: 'LINEAR',
      desc: '矩阵是有限维线性映射在选定基下的坐标表示。矩阵乘法对应映射复合。',
      formula: '$T(\\mathbf{x}) = A\\mathbf{x}$'
    },
    determinant: {
      title: '行列式',
      tag: 'LINEAR',
      desc: '方阵的一个标量不变量。几何上表示由列向量张成的平行体的有向体积。$\\det A = 0 \\iff A$ 不可逆。',
      formula: '$\\det(AB) = \\det A \\cdot \\det B$'
    },
    rank: {
      title: '秩',
      tag: 'LINEAR',
      desc: '矩阵线性独立列（行）的最大数量。秩-零度定理：$\\mathrm{rank}(A) + \\dim \\ker A = n$。',
      formula: '$\\mathrm{rank}(A) + \\dim N(A) = n$'
    },
    eigen: {
      title: '特征值与特征向量',
      tag: 'LINEAR',
      desc: '$A\\mathbf{v} = \\lambda \\mathbf{v}$ 中的 $\\lambda$ 为特征值，$\\mathbf{v}$ 为特征向量。刻画线性变换在特定方向上的伸缩。',
      formula: '$\\det(A - \\lambda I) = 0$'
    },
    diagonalize: {
      title: '相似对角化',
      tag: 'LINEAR',
      desc: '若 $A$ 有 $n$ 个线性无关特征向量，则可写为 $A = PDP^{-1}$。对称矩阵一定可正交对角化。',
      formula: '$A = P D P^{-1}$'
    },
    systemLinear: {
      title: '线性方程组解结构',
      tag: 'LINEAR',
      desc: '非齐次通解 = 特解 + 齐次通解。$AX = b$ 的解集为仿射子空间。',
      formula: '$X = X_p + X_h$'
    }
  };

  // ---- 一元函数知识点识别 ----
  function detectSingle(expr) {
    const s = expr.replace(/\s+/g, '').toLowerCase();
    const ids = new Set();

    if (/sin|cos|tan|cot|sec|csc/.test(s)) ids.add('trig');
    if (/exp\(|e\^/.test(s)) ids.add('exp');
    if (/\bln\(|\blog\(/.test(s)) ids.add('log');
    if (/\//.test(s) && !/^\d+\/\d+$/.test(s)) ids.add('rational');
    if (/\^\s*[2-9]|\^\s*\d{2,}/.test(s) || /x\*x/.test(s)) ids.add('polynomial');
    if (/^[\d\+\-\*\/\^x\.\(\)\s]+$/.test(s) && /\^/.test(s)) ids.add('polynomial');

    // 通用微积分概念一定加入
    ids.add('limit');
    ids.add('derivative');
    ids.add('extremum');
    ids.add('integral');

    return Array.from(ids).map(id => Object.assign({ id }, CONCEPTS[id]));
  }

  function detectMulti(expr) {
    const s = expr.replace(/\s+/g, '').toLowerCase();
    const ids = new Set(['partial', 'gradient']);
    if (/sin|cos|tan/.test(s)) ids.add('trig');
    if (/exp\(|e\^/.test(s)) ids.add('exp');
    if (/x\^2.*-.*y\^2|y\^2.*-.*x\^2/.test(s)) ids.add('saddle');
    ids.add('extremum');
    return Array.from(ids).map(id => Object.assign({ id }, CONCEPTS[id]));
  }

  function detectMatrix(matrix) {
    const ids = new Set(['matrix', 'determinant', 'rank', 'eigen', 'systemLinear']);
    if (matrix.length === matrix[0].length) ids.add('diagonalize');
    return Array.from(ids).map(id => Object.assign({ id }, CONCEPTS[id]));
  }

  // ---- 输入解析 ----
  function parseSingle(str) {
    if (!str || !str.trim()) throw new Error('请输入函数表达式');
    const node = math.parse(str);
    return { expr: str.trim(), node, tex: node.toTex({ parenthesis: 'auto' }) };
  }

  function parseMulti(str) {
    if (!str || !str.trim()) throw new Error('请输入二元函数表达式');
    const node = math.parse(str);
    return { expr: str.trim(), node, tex: node.toTex({ parenthesis: 'auto' }) };
  }

  function parseMatrix(str) {
    if (!str || !str.trim()) throw new Error('请输入矩阵');
    const rows = str.trim().split(/\n|;/).map(line => line.trim()).filter(Boolean);
    const M = rows.map(row => row.split(/[,\s]+/).map(Number));
    const n = M[0].length;
    for (const row of M) {
      if (row.length !== n) throw new Error('矩阵每行元素个数应一致');
      if (row.some(v => Number.isNaN(v))) throw new Error('矩阵元素必须是数字');
    }
    const tex = '\\begin{pmatrix}' +
      M.map(r => r.join(' & ')).join(' \\\\ ') +
      '\\end{pmatrix}';
    return { matrix: M, rows: M.length, cols: n, tex };
  }

  global.MathLensParser = { parseSingle, parseMulti, parseMatrix, detectSingle, detectMulti, detectMatrix, CONCEPTS };
})(window);
