# MathLens · 数学可视化解析器

面向高等数学 / 线性代数的浏览器端数学可视化工具，支持一元函数、二元函数、矩阵的解析、可视化与知识点讲解。

## 功能

- **一元函数**：图像、一/二阶导数、不定积分、零点、极值、极限
- **二元函数**：3D 曲面、偏导数、Hessian 判别
- **矩阵/线性代数**：热力图、行列式、秩、特征值、可逆性

## 使用

双击 `index.html` 用浏览器打开即可（需联网加载 CDN）。

## 技术栈

纯前端，无后端：

- [math.js](https://mathjs.org/) — 表达式解析与数值计算
- [nerdamer](https://nerdamer.com/) — 符号求导 / 积分 / 解方程
- [Plotly.js](https://plotly.com/javascript/) — 2D / 3D 绘图
- [MathJax](https://www.mathjax.org/) — LaTeX 公式渲染

## 项目结构

```
数学可视化工具/
├─ index.html         主页面
├─ css/style.css      深空科技感主题
└─ js/
   ├─ parser.js       表达式解析 + 知识点识别
   ├─ solver.js       符号求解
   ├─ visualizer.js   Plotly 2D/3D 绘图
   └─ app.js          交互总调度
```

## 部署

已通过 Cloudflare Pages 静态托管，见页面顶部链接。

## License

MIT