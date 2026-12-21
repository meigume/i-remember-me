# i remember me

**时隔一个月，我还记得我是哪个领域的专家。**

也记得那张表为什么少了三行，改了统计口径，论文里的哪张表得跟着重算。

今天用 Codex 读论文，明天换 DSH 整理想法。一个月后，换一个能读取项目指令、运行本地工具的助手，仍能沿用之前的研究规则和进度。

[下载 v0.2.0 源码 ZIP](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/research-memory-0.2.0-source.zip) · [校验清单](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/SHA256SUMS-0.2.0.txt) · [发行页与离线包](https://github.com/meigume/i-remember-me/releases/tag/v0.2.0) · [English](README_EN.md)

**目录**　[一、资料存放](#一研究资料放在哪里) · [二、工作流程](#二一次研究如何留下记录) · [三、协作实例](#三两个助手如何接续) · [四、数据安全](#四我的数据去了哪里) · [五、安装使用](#五安装与日常使用) · [六、参考与许可](#六设计参考与许可)

## 一、研究资料放在哪里

**当前下载版 v0.2.0** 随附 [research-memory](skills/research-memory/SKILL.md) 技能。一个项目文件夹就能开始，GitHub 私有仓库可选。

| 位置 | 保存什么 | 什么时候用 |
|---|---|---|
| 本地共享记忆 `.research-memory` | 研究决定、处理规则、来源、历史版本和依赖 | 助手接续研究、核查改动影响 |
| 本地知识库 `.research-memory/views/library` | 从记录生成的六个栏目 | 你阅读笔记、追踪研究进度 |
| GitHub 私有仓库（可选） | 经你批准的摘要和提交历史 | 跨设备查阅或协作 |

**正在测试的下一版** 采用两个技能、两个本地文件夹和一个可选私库。`project-memory` 负责整理研究想法和资料，`research-memory` 负责记录与交接。完整记忆留在 `.research-memory`，独立的 `library` 文件夹用于检查准备同步的脱敏摘要。当前下载版不含这项改动。

## 二、一次研究如何留下记录

读论文时记下证据和局限，把新想法连到原文。处理数据时记下样本范围和去重规则。以后修改规则，助手能沿着引用找到需要复核的表格。

```mermaid
flowchart TD
    A["你交代研究任务"] --> B["Codex 或 DSH 查上次的规则"]
    B --> C["记录新成果、依据和依赖"]
    C --> D["本地共享记忆"]
    D --> E["六栏知识库"]
    D -->|"下次接续"| B
    D -->|"仅在授权后同步摘要"| F["GitHub 私有仓库"]
```

[古法科研 · 六栏模板](templates/library/README.md)　论文知识图谱 · 论文精读 · 文献脉络 · 研究想法 · 研究项目 · 数据资源

![用教学数据从阅读笔记追溯到研究项目](docs/demo/library.gif)

## 三、两个助手如何接续

**两个助手同时做研究时，怎样知道对方刚完成了什么？** 下面是一次真实协作的脱敏记录。

| 时间 | 同一项目发生了什么 |
|---|---|
| 14:44 | DSH 读取规则，开始跨期比较。 |
| 14:52 | Codex 保存缺失记录核查结果。 |
| 保存前 | DSH 发现记录变化，刷新并阅读 Codex 的新成果。 |
| 15:00 | DSH 保存分析，保留已有核查结果。 |
| 15:01 | DSH 经授权同步私库并核对档案。 |

**只说“接着上次做”呢？** 在另一次候选版桌面测试中，用户只给出研究名称和问题。DSH 从其他目录找到项目，沿用 15 分钟分组规则，算出两组月均试验次数为 5 次和 2 次。前者是后者的 2.5 倍。预算差异尚未排除，不能推断因果。

这次没有追问路径，跨目录写入需要三次审批。共享记忆已更新，独立摘要文件夹没有更新。测试未推送到 GitHub。

## 四、我的数据去了哪里

| 资料 | 本地 | 自己的 GitHub 私有库 | 本公开仓库 |
|---|---|---|---|
| 原始微观数据、敏感明细、未发表论文 | 保留原文件 | 工具不自动上传 | 不收集 |
| 完整研究记录、文件路径、内部备注 | 共享记忆 | 不自动同步 | 不收集 |
| 你批准的脱敏笔记、研究进度和处理规则 | 可预览 | 授权后同步 | 不收集 |
| 通用工具、模板和虚构教学数据 | 下载后可用 | 无需同步 | 公开提供 |

记录工具可离线运行。使用云端助手、插件或手动提交 Git 时，资料仍可能离开电脑。敏感明细尽量交给本地脚本计算，只向助手提供必要的汇总。私库无法替代完整备份。[安全说明](SECURITY.md)

## 五、安装与日常使用

### 让 AI 帮你安装

在新空目录打开助手，将页首发行页链接和这段话一起发给它。

> 请安装 i remember me v0.2.0。检查 Node.js 至少为 24.14，下载源码 ZIP 和校验清单。哈希一致后解压，在旁边新建 my-study，使用源码里的 bin/research-memory.js 执行 init --library --assistants。核对 status 和六栏知识库。不要覆盖已有文件、修改全局设置或连接私库。

### 自己安装

安装 [Node.js](https://nodejs.org/en/download) 24.14 或更高版本。把页首 ZIP 和校验清单放入新目录，用 Windows PowerShell 在该目录运行：

```powershell
node --version
Get-FileHash ./research-memory-0.2.0-source.zip -Algorithm SHA256
Get-Content -Encoding UTF8 ./SHA256SUMS-0.2.0.txt
```

确认 ZIP 的 SHA256 与清单同名行一致后再继续。已有项目请先看[升级说明](docs/release.md)。

```powershell
Expand-Archive ./research-memory-0.2.0-source.zip ./tools
node ./tools/examples/library/demo.js
New-Item -ItemType Directory my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node ../tools/bin/research-memory.js init --library --assistants
    node .research-memory/tool/bin/research-memory.js status
}
```

教学示例在单独目录运行。新项目应显示 `current: 0` 和空的 `open`，打开 `.research-memory/views/library/README.md` 可看到六个栏目。

### 试一次交接

用 Codex 打开 **my-study**，确认已读取 `AGENTS.md`，然后说：

> 记下研究想法「检索资料更快，会让团队做更多试验吗？」先当作假设，记录还缺哪些证据。只在本地保存。

用 DSH 打开同一项目，新建会话，问「上次的假设是什么？还缺哪些证据？」对照 `.research-memory/views/README.md` 核查回答。

[助手设置](docs/assistants.md) · [私库同步与命令说明](docs/cli.md) · [其他安装方式](docs/release.md)

## 六、设计参考与许可

借鉴 [OpenViking](https://github.com/volcengine/OpenViking) 的分层读取思想。先读索引，再按需查证据，无须部署单独的记忆服务。

[MIT 开源许可证](LICENSE)
