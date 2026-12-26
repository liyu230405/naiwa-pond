# 本机接入与安全 · Security

## 先判断要不要安装

只想体验互动时，可以在普通浏览器中直接打开随版本发布的离线 HTML。它不需要客户端权限。示例限制外部资源与网络请求，本地选择的图片只用于当前页面。文件名、图片和操作记录不发送给作者。示例与桌宠使用不同的存档键。

桌面接入需要信任第三方主题引擎和本项目的代码。Dream Skin 使用本机回环调试连接，上游说明这个接口没有身份验证。同一台电脑上的其他进程可能看到或操作客户端界面。请仔细阅读 [Dream Skin 的安全说明](https://github.com/Fei-Away/Codex-Dream-Skin/blob/v1.5.26/SECURITY.md)。如果是共用电脑或敏感工作环境，优先使用离线试玩。

## 变更范围

- 构建和安装工具使用 Node.js 内置模块。它们不打开调试端口，不启动或终止进程，不添加后台服务，不改官方客户端签名。
- 桌面适配器只针对 macOS 1.5.26 的已知原版用户级引擎文件。它复用宿主对桌宠视图的判断，并将互动限制在绑定的宠物上。来源、范围和恢复流程见 [README](README.md)。
- 默认只做检查。使用 `--apply` 时，会在引擎目录保留初始备份和安装摘要，并以原子重命名替换目标文件。遇到未知改动会停止。不要运行来历不明的修改版。若有残留的 `busy` 目录，请先确认没有安装或恢复进程在运行。
- `--current` 从用户配置解析当前自定义宠物 ID。绑定后的本地脚本含有该 ID。不要分享它、本机配置、应用日志或调试信息。
- 桌宠把分数、亲密度、装扮、上次互动时间和最近投喂时间写入本机 Web 存储。缺少可写存储时仅保留当前会话的记录。没有分析或遥测模块。
- 还原源码后需要重启主题会话。暂停主题或还原本项目不会主动关闭宿主已有的调试连接。要结束该连接，请退出所有相关客户端进程，再按官方默认方式打开应用。

## 报告问题

请通过 GitHub 的私密漏洞报告功能提交安全问题（如果已启用）。若无法私密提交，可先开一个不含细节的 Issue 请求联系。不要在公开区域粘贴令牌、个人配置、完整截图或可利用的细节。

## English

The optional adapter modifies a verified, user-owned Dream Skin 1.5.26 file. Dream Skin's existing local debugging interface is unauthenticated. Other processes on the same machine could reach the client. Review the [upstream threat model](https://github.com/Fei-Away/Codex-Dream-Skin/blob/v1.5.26/SECURITY.md). Use the offline preview if that risk is unacceptable.

No new service, listener or login item is created. Keep the bound script, local configuration and progress private. Restoring files does not close a host debugging session. Fully exit the client and reopen it normally. Report sensitive issues privately. If private reporting is unavailable, open a public issue requesting contact without including confidential details.
