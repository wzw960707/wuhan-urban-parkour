# 江城疾跑 / Wuhan Urban Parkour

基于 Vite、Three.js 和原生 ES Modules 的三车道跑酷。以武汉地标为原型，沿江汉路与江汉关、武汉长江大桥、黄鹤楼与蛇山古道、光谷广场循环奔跑。每段 240 米，空间与比例为玩法做了艺术化调整。

## 启动

使用 Node.js 22.12+ 和支持 WebGL 2 的现代浏览器。在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。测试和预览生产版本可运行以下命令。

```sh
npm test
npm run build
npm run preview
```

`dist/` 可部署到静态 HTTP 服务。依赖安装完成后，运行时无需外网。所有贴图、模型和音效在本地生成，中文使用系统字体。

## 操作

| 动作 | 键盘 | 触屏或触控板 |
| --- | --- | --- |
| 变道 | A / D 或 ← / → | 左右滑动 |
| 跳跃、二段跳 | W、↑ 或空格，空中再按一次 | 上滑一次或两次 |
| 滑铲、空中速降 | S、↓ 或 Shift | 下滑 |
| 满能量冲刺 | E | 点左下角能量条 |
| 暂停、继续 | Esc 或 P | 点暂停、继续奔跑 |

跟随通币走空车道，跳过围挡和单车，滑过限高架，避开公交。开局有一层护盾。通币增加 2% 能量，热干面增加 40% 并补盾，满能量可无敌冲刺 4 秒。磁铁吸附通币 9 秒，双倍积分牌持续 10 秒。连续收集和极限闪避可提升倍率。右上角可静音和切换三种氛围，成绩与偏好保存在本机浏览器。

## 源码

- `src/main.js` 负责主循环、状态切换与输入，`src/style.css` 负责响应式界面。
- `src/game/run.js` 与 `route.js` 负责固定步长物理、路线生成和计分，`tests/run.test.js` 验证核心玩法。
- `world.js`、`landmarks.js`、`bridge.js`、`sky.js`、`textures.js`、`geometry.js` 负责街区复用、地标、光照和程序化纹理。
- `runner.js`、`models.js`、`effects.js`、`audio.js` 负责角色、道具、反馈和 Web Audio 音效。
- `ui.js`、`icons.js`、`logo.js` 负责菜单、HUD 和手绘标题。
