# 开发与测试

安装 Node.js 22 或更新版本，在仓库根目录执行以下命令。不需要安装 npm 依赖。

```sh
node tools/build.mjs
npm test
```

- `src/pond.js` 管理手势、宿主状态、动作播放、养成、菜单和生命周期。
- `src/emotions.js` 声明姿态、停留时间和从委屈到被哄好的过渡。
- `src/games.js` 管理六种小游戏。每局单独持有动画帧和输入状态。
- `art/base-anchors.json` 记录 V2 图集各姿态的头顶定位。索引为行号乘 8 再加列号，坐标相对于 192 × 208 单元格。基础图集由使用者提供，不能把参考图、安装文件或素材库直接提交。
- `art/moods.webp` 包含 6 列、9 行透明画面。顺序对应 `emotionLibrary().storyIDs`。每个 `art/mood-anchors.json` 元组依次记录头顶横坐标、上边缘、左边缘、宽度、高度。替换角色时请同时检查坐姿、睡姿和帽子。
- `tools/build.mjs` 只使用仓库文件。开发预览用同一份交互代码和本机测试页面。渲染函数打包后在自己的作用域运行，新增依赖必须显式传入。
- `tools/adapter.mjs` 存放严格限定的宿主适配。不要修改宿主的调试连接设置、绕过版本校验或将交互扩展到对话页面。

## 可选的桌面安装回归测试

如有未改动的 Dream Skin 1.5.26 源码，将 `POND_STOCK_FILE` 设为其 macOS 原始脚本的路径。测试只读原件，在临时目录模拟首次安装、重复安装、拒绝覆盖外部修改和还原。没有该文件时，此项会跳过。

```sh
POND_STOCK_FILE=../Codex-Dream-Skin/macos/scripts/injector.mjs npm test
```

## 可选的浏览器交互测试

使用 Python 3.10+ 与 Playwright。测试只打开构建出的离线预览，模拟时间时只更改测试浏览器的本地记录。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
node tools/build.mjs
python tests/interaction.py
```

也可通过 `POND_BROWSER` 指定本机 Chromium 可执行文件。测试会检查点击、击掌、投喂、天气和装扮，切换九种情绪，完成每种小游戏，最后检查重开页面后的分数。

## 提交前

请写清复现步骤、期望和实际结果。新增素材请附来源、作者和许可。不要提交登录信息、本地路径、实际桌宠 ID、运行记录或包含对话的截屏。发送改动前请确认自己有权按项目已有许可提供相应内容。
