# 奶蛙池塘 · Naiwa Pond

摸摸头，它会举手等你击掌。戳戳肚子，它会笑。好久没逗它，它就坐下来抱住膝盖，等你靠近时偷偷抬眼看一看。

给 macOS 上的 Codex 奶蛙桌宠加上 **9 种心情、6 个小游戏和本地养成**。日常互动直接发生在原有桌宠上。

[下载离线试玩](https://github.com/liyu230405/naiwa-pond/releases/latest/download/naiwa-pond-preview.html) · [桌面安装](#桌面安装) · [来源与许可](CREDITS.md) · [English](README.en.md)

![离线试玩，选中心情菜单中的抱膝委屈，奶蛙缩在荷叶上](docs/preview.png)

*这是离线试玩画面。桌面版只在原来的奶蛙脚边增加草莓和荷叶，菜单随点随开。*

## 先玩一会儿

下载上面的 HTML 文件，在本机浏览器里打开。不必登录，也不需要安装依赖。首次打开请点奶蛙右脚边的 **绿荷叶 → 心情 → 抱膝委屈**，再摸摸它。

试玩页用本项目的心情帧代演基础动作。想看原版跑步、跳跃和转头，可以通过「选本地图集」载入自己有权使用的 V2 透明 PNG 或 WebP，尺寸为 1536 × 2288。图片留在浏览器内，刷新后恢复示例。

## 它会怎么回应

| 动作 | 奶蛙的反应 |
| --- | --- |
| 点头，再点手掌上的亮圈 | 招手、击掌。6 秒内摸头 3 次会害羞地捂脸 |
| 点肚皮，或不按键来回扫过肚子 | 大笑、怕痒。6 秒内戳 5 次会假装生气，摸一下头就和好 |
| 双击、拖动 | 蹦高，或者跟着你跑。连续三次双击有彩蛋 |
| 按住头顶约 0.7 秒 | 打哈欠、蜷起来睡觉。再轻轻点一下叫醒它 |
| 把草莓拖到嘴边或肚子上 | 吃掉草莓。两分钟喂 3 颗，它会摸摸圆肚子 |
| 点绿荷叶 | 换帽子、切换天气、预览工作表情，或打开小游戏和养成记录 |

在桌面上，**Shift + 单击**保留 Codex 原来的点击行为。可以在「玩法」里打开水滴声或让按钮在空闲时淡出。

### 九种小情绪

<p align="center"><img src="docs/moods.gif" width="408" alt="奶蛙托腮发呆、抱膝委屈、蜷着打盹、假装生气、捂脸害羞、吃饱揉肚、得意叉腰、想要抱抱和荷叶听雨"></p>

大约 3 分钟没被逗，它会托腮发呆。12 分钟后开始抱膝，30 分钟后蜷起来睡。鼠标靠近会抬眼，摸摸它就张手求抱抱。游戏过关后它会叉腰得意，下雨时还会撑起荷叶。任务提醒会打断或推迟闲置动作。想安静工作，可以在「心情」里关掉自动心情。

### 六个小游戏

| 游戏 | 玩法 |
| --- | --- |
| 击个掌 | 等奶蛙举手，点中掌心 3 次 |
| 戳泡泡 | 戳破 8 个向上漂的泡泡 |
| 接草莓 | 左右移动，接住 5 颗草莓 |
| 捉萤火虫 | 在夜色里找到 5 只萤火虫 |
| 跳荷叶 | 按住蓄力，指针进绿区松开，成功落地 3 次 |
| 跟拍节奏 | 记住亮灯顺序，依次完成 3、4、5 拍 |

摸头或戳肚子加 1 点亲密度，投喂加 3 点，游戏过关加 5 点。每 30 点升一级。不玩也不会扣分。进度和装扮保存在本机，预览和桌宠各用自己的存档。

## 桌面安装

这是非官方的可选适配器。它只支持 **macOS 上原版 Dream Skin 1.5.26** 的指定脚本。适配时使用的桌面客户端为 26.1218.51550。其他版本的界面结构可能不同。

> [!IMPORTANT]
> Dream Skin 使用本机调试接口，会让同机的其他进程有机会访问应用界面。请先看[安全说明](SECURITY.md)。如果不接受这一依赖，请使用离线试玩。安装工具不会启动调试服务、修改官方应用包或注册登录项。

1. 准备 Node.js 22 或更新版本，以及已安装并正常工作的 [Dream Skin 1.5.26](https://github.com/Fei-Away/Codex-Dream-Skin/releases/tag/v1.5.26)。
2. 在 Codex 中安装并选中自己有权使用的奶蛙桌宠。基础版可参考 [timerring 的安装说明](https://github.com/timerring/codex-pet-naiwa#手动安装)。确认原来的奶蛙已经显示。这个仓库不包含上游基础图集。
3. 保存工作，完整退出当前主题会话和客户端。在终端下载源码，检查本机版本并预览修改。

```sh
git clone https://github.com/liyu230405/naiwa-pond.git
cd naiwa-pond
node tools/pond.mjs status
node tools/pond.mjs install --current
```

4. 确认预检成功后再写入。使用 Dream Skin 重新启动主题会话，唤醒原来的奶蛙。

```sh
node tools/pond.mjs install --current --apply
```

`--current` 仅在本机从 `~/.codex/config.toml` 解析当前自定义桌宠的选择。若直接使用 `~/.codex/pets/naifrog/` 下的本地桌宠，可省略 `--current`，默认绑定 `custom:naifrog`。不要把自己的配置、绑定后的文件或存档提交到仓库。

工具只改用户目录里的 `~/.codex/codex-dream-skin-studio/scripts/injector.mjs`，原文件备份在同一引擎目录的 `naiwa-pond-backup/`。校验失败会停止。请勿手工跳过检查。切换到其他桌宠后控件自动撤下。

### 还原

保存工作并退出主题会话，执行以下两条命令。第一条只预览，第二条才恢复原文件。随后重新启动主题会话。

```sh
node tools/pond.mjs restore
node tools/pond.mjs restore --apply
```

还原不删除养成进度。若升级重装了主题引擎，应先运行 `status`。遇到未知版本或其他修改，请保留现有文件，等待适配。

## 本地构建和测试

```sh
node tools/build.mjs
npm test
```

构建只用 Node.js 内置模块。生成的 `dist/naiwa-pond-preview.html` 可以直接在本地打开，`dist/naiwa-pond.js` 是供适配器使用的渲染代码。构建不会更改本机安装。可选的交互回归测试和安装还原测试见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 来源与许可

基础形象与动作参考 [timerring/codex-pet-naiwa](https://github.com/timerring/codex-pet-naiwa)，其上游还注明了 [Nitrogen216/awesome_pets](https://github.com/Nitrogen216/awesome_pets) 和 [LynnShaw/naiwa-pet](https://github.com/LynnShaw/naiwa-pet)。桌面接入基于 [Fei-Away/Codex-Dream-Skin](https://github.com/Fei-Away/Codex-Dream-Skin)。

本项目的代码、文档与自制 SVG 图标按 [MIT](LICENSE) 开源。新制作的心情图集和预览为 AI 辅助创作的同人视觉素材，单独列于[来源与许可](CREDITS.md)，不在代码的 MIT 授权范围内。项目与 OpenAI 及角色权利方无官方关联。
