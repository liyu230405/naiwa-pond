# 来源与许可 · Credits

感谢下面的创作者。仓库许可证说明的是贡献者有权许可的内容，不能代替底层角色和第三方素材的授权。

## 奶蛙形象和基础动作

**[timerring/codex-pet-naiwa](https://github.com/timerring/codex-pet-naiwa/tree/3c0cd7ca231f02e0d4d6956fc6ce86eb9f0cfb50)** 是这套互动的视觉参考和最初适配的桌宠。我们参照了它的黄色造型、奶油肚皮、绿色眼睛、棕色手脚、捧腹大笑和动作排列，并根据这一版本的头部位置记录了 [基础图集锚点](art/base-anchors.json)，让帽子能跟着角色动。感谢 timerring。

上游在 [Credits 和许可证](https://github.com/timerring/codex-pet-naiwa/blob/3c0cd7ca231f02e0d4d6956fc6ce86eb9f0cfb50/README.md?plain=1#L139-L146) 中列出了两个更早的来源。

- [Nitrogen216/awesome_pets](https://github.com/Nitrogen216/awesome_pets)
- [LynnShaw/naiwa-pet](https://github.com/LynnShaw/naiwa-pet)

上游明确将所列第三方素材排除在其 MIT 授权范围之外。本仓库保留 [timerring 的 MIT 声明](licenses/naifrog-MIT.txt)，没有打包该仓库的基础图集、原视频、表情包、音频或任何原始参考截图。桌面版本使用用户在客户端已经选中的图集。离线试玩默认只使用本项目制作的心情帧。

## 桌宠接入

**[Fei-Away/Codex-Dream-Skin](https://github.com/Fei-Away/Codex-Dream-Skin/tree/5ec068e6aba72314ffbc884e459e9d162253dfa1)** 提供 macOS 主题引擎。感谢 Fei-Away 和 Codex Dream Skin Studio 贡献者。

[本地适配器](tools/adapter.mjs) 的匹配片段及修改位置来自 [macOS 1.5.26 的脚本](https://github.com/Fei-Away/Codex-Dream-Skin/blob/5ec068e6aba72314ffbc884e459e9d162253dfa1/macos/scripts/injector.mjs)。对应的 [MIT 声明](licenses/Dream-Skin-MIT.txt) 随源码提供。仓库没有打包 Dream Skin 应用、完整主题引擎、壁纸、主题预设或 ChatGPT 客户端。

## 新增画面、界面与音效

- [九组心情图集](art/moods.webp) 是基于上述奶蛙形象和用户提供的造型参考，用 OpenAI ImageGen 辅助生成的 54 幅新姿态。按行统一比例，对齐落脚位置后排成 6 列、9 行。动作包括发呆、抱膝、打盹、假装生气、害羞、揉肚、得意、拥抱和荷叶听雨。
- [动态预览](docs/moods.gif) 从新增图集渲染。[试玩截图](docs/preview.png) 来自本项目离线示例，未载入第三方基础图集。示例里用心情帧临时代演跑步、跳跃等基础动作。
- 互动逻辑、六个小游戏、养成系统、[SVG 图标](art/icons.svg)、试玩页中的池塘场景和程序合成的短促水滴声均在本项目中制作。没有引入音乐、第三方音效样本或字体文件。

## 许可边界

本项目自行编写的程序、文档和 SVG 图标按 [MIT](LICENSE) 开源。保留随附的第三方版权和许可声明。

心情图集、动图和截图属于奶蛙同人视觉材料，未纳入代码的 MIT 许可。本项目不主张拥有底层角色的专有权，不为角色形象、商标、第三方作品或其商业使用提供额外授权。若需独立分发、改编或商用这些画面，请先确认相应权利。也可以换用自己拥有权利的角色和图集。

这是非官方社区项目，与 OpenAI、上游项目及角色权利方没有隶属或代言关系。若署名遗漏或素材需要处理，请通过 [Issues](https://github.com/liyu230405/naiwa-pond/issues) 提供作品链接和应更正的信息。

## English

The base character design, action layout and head placement reference come from **timerring/codex-pet-naiwa**, which credits **Nitrogen216/awesome_pets** and **LynnShaw/naiwa-pet**. Their third-party materials are outside the upstream MIT grant. No upstream base sheet, audio, video or reference screenshot is bundled. The macOS adapter targets **Fei-Away/Codex-Dream-Skin v1.5.26**. Both upstream notices are preserved in [licenses](licenses/).

Project-authored code, documentation and SVG icons are MIT-licensed. The nine-row emotion strip, GIF and screenshots are AI-assisted fan visuals inspired by the referenced character. They are excluded from the software license. No rights to the underlying character, brand or third-party work are granted here. Check the relevant permissions before redistributing artwork or substitute art you have the right to use.
