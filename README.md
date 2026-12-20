# i remember me

**时隔一个月，我还记得我是哪个领域的专家。**

也记得那张表为什么少了三行，当时按哪一年统计，改了口径以后，论文里的哪张表得跟着重算。

**我的研究，留在我的电脑里。**

研究记忆默认保存在本地，断网也能查。原始微观数据可以始终留在本机。需要跨设备查阅进度时，可以只把亲自核对过的脱敏摘要同步到自己的 GitHub 私有仓库。

**换一个 AI，研究不用从头再来。**

今天用 Codex，明天用 DSH，一个月后换一个新的助手，依然可以沿用之前的研究规则和处理进度。只要新助手能访问同一个项目文件夹、读懂项目指令并运行工具，就能接着上次的记录做。

**一个技能、一个本地文件夹、一个可选的 GitHub 私有仓库。**

| 组成 | 做什么 |
|---|---|
| 一个技能 · `research-memory` | 告诉助手开工前先查什么，结束时该记下哪些决定。 |
| 一个本地文件夹 | 项目内的 `.research-memory/` 保存研究进度、处理规则、版本和成果之间的引用关系。 |
| 一个 GitHub 私有仓库 · 可选 | 只同步你授权的摘要，方便换设备查阅。完整接续仍需本地项目。 |

[MIT 开源许可证](LICENSE) · [两个 AI 同时做研究](#两个-ai-同时做研究) · [隐私与数据安全](#隐私与数据安全)

[自带技能、第三方插件与作者](#这套工作流由谁提供) · [DSH Less Thinking 联动](#让-dsh-少走弯路也能把研究做完)

[English](README_EN.md) · [两分钟体验](#两分钟体验) · [三组教学案例](examples/README.md) · [设计参考与致谢](#设计参考与致谢) · [核心架构](#核心架构) · [接入 AI 助手](docs/assistants.md) · [科研技能与插件](#科研技能与插件) · [开源维护功能清单](#开源维护功能清单) · [命令参考](docs/cli.md) · [数据安全](SECURITY.md)

上个月让 Codex 按签约年统计合同。一个月后，打开同一个项目，换 DSH 接着做。

> 沿用上次的规则，改按公告年再算一份，原表留着。

Research Memory 把**上次怎么算、用了哪些文件、哪些表还在引用旧结果**记在项目里。助手加载项目规则后，可以从同一份记录接着工作。论文投稿时，还可以把指定版本和已登记的上游文件一起保存。

**0.1.0-rc.6 · 发布候选版** · [第一次使用](#第一次让-ai-维护研究记录) · [升级已有项目](docs/release.md#升级已有项目)

## 隐私与数据安全

默认不绑定远端，记忆工具无需把研究内容发送给开发者。把原始资料留在本地、缩小同步范围，可以减少意外公开研究资料的机会。

| 资料 | 本工具默认保存在本地 | 允许本工具同步至私有仓库 |
|---|---|---|
| 原始数据、未发表论文、样本明细 | 留在原项目目录 | 不上传文件 |
| 完整研究记忆、历史版本、冻结文件 | 保存在本机 | 不同步整库 |
| 研究进度和数据处理规则 | 保存在本机 | 仅限另写并授权的摘要 |

**本地保存无法保证零泄露。** 云端模型可能收到你放进对话的内容，插件也可能读取文件。处理敏感数据时，用本地脚本计算，只让助手看到必要的汇总。启用同步前检查预览、私库访问权限和插件权限。开源仓库只分发工具、文档和教学示例。

**换了助手，保密要求也跟着走。** Codex 登记明细处理事项时填入 `"localOnly": true`，DSH 续做时即使忘记写这个字段，工具也会拒绝给同一事项添加共享摘要。另建汇总事项，检查预览后再同步。项目目录和模型能看到的内容仍须单独管理，详见[安全边界](SECURITY.md)。

需要 Node.js 24.14 或更高版本。没有第三方运行时依赖。默认离线，可单独使用。GitHub 同步为可选实验功能。

## 这套工作流由谁提供

**Research Memory 记住上次怎么算，[DSH Less Thinking](https://github.com/meigume/dsh-lessthinking) 帮 DSH 判断这次需要查多深。** 前者随包安装，后者是我们维护的可选配套项目。只使用核心功能时，无需安装下列外部工具。

| 来源 | 我们实际用到的技能与插件 |
|---|---|
| 本项目自带 | [research-memory](skills/research-memory/SKILL.md) 记录口径、版本、依据和依赖 |
| DSH 宿主提供 | [office / office-xlsx · deepseek-ai](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-office/README.md) |
| 第三方技能 | [stata · dylantmoore](https://github.com/dylantmoore/stata-skill/tree/main/plugins/stata/skills/stata) · [minimax-xlsx · MiniMax-AI](https://github.com/MiniMax-AI/skills/tree/main/skills/minimax-xlsx) |
| 第三方检索插件 | [Free Search · DDDMUC](https://github.com/DDDMUC/dsh-free-search) · [ModSearch · liustack](https://github.com/liustack/modsearch/blob/main/docs/dsh.md) |
| 第三方记忆、提醒与交付插件 | [Mneme · slow-stack](https://github.com/slow-stack/mneme) · [Todo Reminder · Meltllsy](https://github.com/Meltllsy/dsh-todo-reminder) · [QQ Bot · tencent-connect](https://github.com/tencent-connect/dsh-qqbot) |

[安装方法与协作实例](#科研技能与插件) · [设计参考与致谢](#设计参考与致谢)　[OpenViking · volcengine](https://github.com/volcengine/OpenViking) 是分层读取的设计参考。外部技能和插件按各自上游说明安装，发行包不分发其代码。

### 让 DSH 少走弯路，也能把研究做完

在项目目录执行 `init --assistants` 后，新会话读到的[项目规则](adapters/project.md)已经区分下面两种任务。可对照 [DSH Less Thinking 的日常规则](https://github.com/meigume/dsh-lessthinking)（`prompts/RULES.md`），先试用规则，再决定是否需要[可选限次插件](https://github.com/meigume/dsh-lessthinking)（`plugin/README.md`）。

| 发给 DSH | 应观察到的行为 |
|---|---|
| QQ 机器人偶尔不回消息，可能是什么原因？ | 先问发生时间和入口中最关键的一项。普通初查先用 1–3 次工具，缺少新证据就停，不登记研究任务。 |
| 继续合同研究，沿用签约年去重规则，按公告年另存统计，保留原表并复核合计。 | 先定位项目和上游记录，核对字段与样本，另存、复算、结清并回读。已授权的同步检查回执，延后批次说明待核验。 |

配套插件对识别出的普通初查从第 6 次起阻止工具调用。上述两条输入在[固定版本分类器](https://github.com/meigume/dsh-lessthinking)（`plugin/tool-limit.mjs` · `a2e2509`）中分别命中故障和放行研究任务。分类测试不衡量实际耗时。若研究任务被误限，报告未完成步骤，按上游说明恢复设置后接续。不要跳过审批或将未核验结果标为完成。

**连续修改可以合并同步。** 已授权自动同步的项目可用 `--defer-sync` 暂存已审摘要，首条起算 30 分钟。按需执行 `sync-due` 检查到期批次。默认离线，不安装后台任务。主动同步或日检可能提前合并，详见[命令参考](docs/cli.md)。

## 两个 AI 同时做研究

DSH 正在比较两个时期的数据，Codex 先完成了缺失值核查。**DSH 在保存前发现项目记录有更新，主动读了 Codex 的核查结果，再提交自己的分析。** 研究者没有在两个会话之间转发结果。

| 时间 | 同一项目里发生了什么 |
|---|---|
| 14:44 | DSH 读取已有规则，开始跨期比较。 |
| 14:52 | Codex 完成缺失记录核查，保存结果。 |
| 随后 | DSH 发现共享记忆有变化。 |
| 提交前 | DSH 主动刷新，读完 Codex 新增的核查结果。 |
| 15:00 | DSH 保存自己的跨期分析。 |
| 15:01 | 经研究者确认，DSH 完成私有仓库同步，核对进度、规则和详细档案。 |
| 15:08 | Codex 又提交了一项更新。三项成果都保留了。 |

**两个 AI 可以同时工作，也能通过共享记录知道对方刚刚完成了什么。**

这次真实协作发生在个人研究版，案例已脱敏。开源版在 `begin` 时记下同一主题的版本。如果另一位助手先提交了更新，`finish` 会暂停保存，助手可用 `refresh` 读取变化，判断是否需要重算。这个检查保护的是研究记录，两个助手仍应分别保存各自的工作文件。

[查看任务与刷新命令](docs/cli.md#任务和检索) · [让两个助手接续同一项目](docs/assistants.md)

### 从上次停下的地方继续

| 研究者想知道什么 | 助手怎样核对 |
|---|---|
| 上次做到了哪一步？ | 用 `handoff 主题` 查进展、规则、文件、复核提示和并行任务。开始可写任务时，`begin` 自动返回摘要。 |
| 现在能改这份表吗？ | 读写前用 `reserve` 登记文件。同一库内允许多人读取，出现写入冲突时暂停。未登记的外部程序仍能修改文件。 |
| 为什么样本量变了？ | 用 `diff 新编号` 对比口径、文件和引用。若已记录同单位同范围的样本量，工具计算净变化并列出仍引用旧版的成果。具体进出原因须按主键核实。 |

[查看读写登记示例](docs/cli.md#文件读写与版本比较)

## 设计参考与致谢

**补录一份合同，哪张表要重算？** 在[合同教学案例](examples/teaching.json)里，假设乙区补录一份入选合同，2021 年签约、2022 年公告。2021 年签约数从 0 变成 1，公告数仍是 0。修订签约表后，助手用 `impact` 查询旧版的引用关系，找到仍在使用旧数字的对照表。下一步就可以直接核对乙区这一行。

| 参考项目 | 值得借鉴的思路 | 在这项研究里怎么用 |
|---|---|---|
| [OpenViking](https://github.com/volcengine/OpenViking) · [分层读取原文](https://docs.openviking.ai/en/concepts/context-model) | 先看摘要和概览，再按需读全文。 | `handoff` 先列出最多 4 项相关成果。选中签约表后，用 `detail` 查去重规则，再回到原始合同核对。 |
| [Mneme](https://github.com/slow-stack/mneme) | 在新会话中找回过去的线索。 | 找到“乙区以前是 0”这条线索后，查当时的文件和版本，分清有合同但未入选、完全没有记录两种情况。 |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 与[下方插件](#dsh-常用插件) | 按任务选择工具，让研究者自己决定需要哪些能力。 | 检索原文、设置提醒或交付文件时再选插件。只做上述复核，用随包工具就够了。 |

感谢这些项目的维护者。OpenViking 在这里是设计参考。Research Memory 自己用 SQLite 保存版本与引用，用 Markdown 展示记录。下方列出我们实际使用过的可选插件，核心工具无需安装它们，也无需单独部署数据库服务。

**具体省了哪几步？** 在已知输入、只需另存新数据文件的离线任务中，原来分别执行的 5 个记忆操作可以合成 [2 次调用](docs/cli.md#本地另存数据)。

1. 开始时，`start-local` 一次完成写入预检、接续任务和文件登记。
2. 复算、另存并回读后，`finish-local` 一次登记成果信号并保存修订，列出受影响的结果。

这里统计的是记忆工具的调用次数。数据计算、文件核验和宿主审批仍然保留。

## 开源维护功能清单

个人研究版改进了一项功能，怎样把它安全地交给其他研究者？例如，旧笔记里的 `v1` 现在可以直接用来查询原始记录。这个改动可以共享，笔记内容和项目路径留在本机。

以下是**维护者在本机配置的工作流程**。安装开源包后，研究者可以使用[研究记录与版本管理功能](#研究版本如何维护)。维护者的定时任务、私人配置和发布权限不随包分发。

| 功能 | 谁来做，怎样检查 |
|---|---|
| 1. 自动检查变化 | 任务结束时，脚本比对工具代码和协作规则的文件指纹。 |
| 2. 双助手接续 | Codex 和 DSH 共用任务进度。已有助手在修改候选时，另一端暂停编辑。 |
| 3. 判断是否适合开源 | 助手逐项区分通用功能和个人设置，记录排除原因。 |
| 4. 脱敏与移植 | 助手在独立的源码副本中重写通用逻辑，用教学数据替代真实材料。 |
| 5. 更新文档 | 助手同步修改中英文首页、版本说明和使用示例。 |
| 6. 测试与打包 | 脚本检查敏感信息和文件清单，解压源码运行测试，再离线安装并运行教学示例。 |
| 7. 生成发布候选版 | 验收通过后，脚本为源码包、安装包和校验清单分配同一个候选编号。 |
| 8. 提醒确认发布 | 助手列出改动、排除项和测试结果。维护者确认具体候选后才能公开推送。 |
| 9. 合并更新与去重 | 暂缓的改动可并入下一次候选。相同候选只提醒一次。 |
| 10. 每日补查 | 本机定时任务检查遗漏，发现未处理的变化后由 Codex 接续。 |

**验证范围**　已在本机验证候选生成、测试失败拦截、离线安装和重复提醒拦截。每日定时触发和 DSH 独立完成整套移植仍待实测。敏感信息扫描仍需配合人工审阅。

## 核心架构

```mermaid
flowchart TD
    U["研究人员"] --> C["Codex"]
    U --> D["DSH"]
    U --> O["其他命令行助手"]
    C --> S["Research Memory Skill"]
    D --> S
    O --> S
    S --> I["按项目名定位 · 可选本机索引"]
    I --> T["项目命令行工具 · 写入前预检"]
    S --> T
    U --> T
    T --> M[("本地共享研究记忆 · SQLite")]
    M --> P["项目进度与数据处理档案"]
    M --> V["版本、引用关系与投稿冻结"]
    M --> E["按主题检索复核经验"]
    M --> A["来源检查、维护审计与备份"]
    M --> G["单独填写、预览并授权的摘要"]
    G -.-> H["可选 · GitHub 私有仓库"]
    style M fill:#e1f2ee,stroke:#177562,color:#123e35
    style G fill:#fff3da,stroke:#ad6b04,color:#674200
```

本地库位于研究项目下的 `.research-memory/`。每个助手在这里登记任务、读取有效版本、保存变更。Markdown 便于阅读，SQLite 保留版本和任务记录。只有主动配置远端并确认共享内容后，才会向指定私有仓库提交摘要。

从其他目录继续研究时，可[登记项目名并配置全局查询](docs/assistants.md#从其他目录接续)。助手可按名称找到项目，在登记任务前检查工作目录和写入权限。

### 从读一篇论文到完成一个研究项目

我们习惯从精读开始，把研究资料分成六个栏目。你可以沿用这个框架组织自己的笔记。工具不会自动创建整套知识库。

| 栏目 | 下次打开时，能回答什么问题？ |
|---|---|
| 论文精读 | 这篇论文怎样衡量核心变量？ |
| 文献脉络 | 哪些研究得出了不同结论，差异出在哪儿？ |
| 论文知识图谱 | 哪些论文讨论同一个机制，彼此有什么联系？ |
| 研究想法 | 哪个猜想还缺证据，怎样检验？ |
| 研究项目 | 上次做到了哪一步，接下来该查什么？ |
| 数据资源 | 用了哪份数据、哪版规则，哪些表需要重算？ |

## 两分钟体验

解压源码，打开项目根目录。下面三条命令不会调用模型、联网或访问个人研究资料。

```sh
node bin/research-memory.js --help
node examples/demo.js
node --test
```

打开示例输出的 `directory`，查看 `.research-memory/views/README.md` 和 `.research-memory/views/rules.md`。每次运行都会新建一个独立的教学项目。

| 示例 | 实际操作 | 可以观察到什么 |
|---|---|---|
| 企业分类 | 将软件纳入服务业口径 | 计数由 2 变为 3，原表被标记待核，投稿版仍能取回原始计数 |
| 司法公开 | 对照裁判年和公开年 | 当年裁判 2 件，只有 1 件当年公开 |
| 采购面板 | 先按签约年归属，再按合同去重 | 甲区 1，乙区 0，丙区缺失。前一案例的覆盖检查经验会出现 |

所有示例都使用[专门编写的教学数据](examples/teaching.json)。结果由示例程序计算，不能用于实证研究。

## 第一次让 AI 维护研究记录

下面使用 Windows PowerShell。先装好 Node.js 24.14 或以上版本，在新终端运行 `node --version` 检查。出现 SQLite 的 `ExperimentalWarning` 时，继续查看命令返回的 JSON 和退出码。下载后对照可信来源的 SHA256SUMS 核对包文件。以下 A、B **任选一种**，均不需要全局安装或 GitHub 账号。

### A · 使用源码 ZIP

解压后在含有本 README 和 `bin` 的目录打开 PowerShell。若刚运行了上面的示例，留在原目录即可。

```powershell
$tool = (Resolve-Path .).ProviderPath
Set-Location ..
```

### B · 使用本地安装包 TGZ

在存放安装包的文件夹打开 PowerShell。安装到当前目录下的新文件夹，保持压缩包原名。

```powershell
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.1.0-rc.6.tgz
$tool = (Resolve-Path ./memory-tools/node_modules/research-memory-cli).ProviderPath
```

### 1. 创建教学项目

继续使用刚才的终端。选择尚不存在的项目名称，避免在已有目录里运行教学示例。

```powershell
node "$tool/bin/research-memory.js" --version
New-Item -ItemType Directory -Path my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node "$tool/bin/research-memory.js" init --assistants
    if ($LASTEXITCODE -eq 0) {
        Copy-Item "$tool/examples/teaching.json" .
        node .research-memory/tool/bin/research-memory.js status
    }
}
```

应看到版本 `0.1.0-rc.6`、`instructions: created`、`current: 0` 和空的 `open`。项目内已有 `AGENTS.md`、助手说明、本地工具和空库。保留 Node.js 即可独立运行。出现 `merge-required` 时，先按提示合并原有指令。

**减少重复确认。** 在项目根目录新建会话。已知输入、仅需新增本地数据文件时，助手可以用 [start-local 和 finish-local](docs/cli.md#本地另存数据) 完成预检、任务和文件登记、成果信号与结清。两次工具调用仍接受宿主审批，实际弹窗次数取决于运行环境。

### 2. 给助手一项研究任务

用 Codex **打开 my-study 文件夹并新建会话**，允许它在项目中读写文件和执行本地命令。使用 DSH 时，先确认它会加载根目录的 `AGENTS.md`，否则把该文件内容放入它的项目指令并重新打开。直接发送这句话即可。

> 请根据 teaching.json，按地区统计 2021 年签约且 selected 为真的合同数。按地区和合同号去重，区分有记录但未入选和完全没有记录，生成汇总文件并说明规则。

### 3. 确认助手确实记住了

回到 my-study 的 PowerShell，输入以下命令。

```powershell
node .research-memory/tool/bin/research-memory.js audit
node .research-memory/tool/bin/research-memory.js status
node .research-memory/tool/bin/research-memory.js detail 1
node .research-memory/tool/bin/research-memory.js check
```

首次成功应看到实际助手名、`completed: 1`、空的 `open`、一条带来源的记录，以及 `alerts: 0`。汇总应为甲区 1、乙区 0、丙区缺失。也可直接打开 `.research-memory/views/README.md` 和 `.research-memory/views/rules.md`。若 audit 为空，先检查打开的文件夹、助手是否加载项目规则、命令执行权限，再检查任务回执。仅有输出表无法证明助手已保存记忆。

**换 DSH 接续。** 用 DSH 打开同一个 `my-study` 目录，新建会话并确认它读取了项目指令。也可以用 Codex 的新会话。把下面这段话发给它。

> 上次怎么算的？沿用地区名单、入选条件、去重和缺失规则，改按 2021 年公告统计。另存一份平行结果，保留原表。解释甲区的变化。

在这个只有两次任务的教学库里，依次核对两份记录、助手身份和未结任务。

```powershell
node .research-memory/tool/bin/research-memory.js detail 2
node .research-memory/tool/bin/research-memory.js audit
node .research-memory/tool/bin/research-memory.js status
node .research-memory/tool/bin/research-memory.js check
```

| 对照 [teaching.json](examples/teaching.json) | 签约年 `signed` | 公告年 `posted` | 核对理由 |
|---|---:|---:|---|
| 甲区 | 1 | 缺失 | 合同 A 重复两行，去重后只计一次，2022 年才公告 |
| 乙区 | 0 | 0 | 当年有合同 B，`selected` 为假 |
| 丙区 | 缺失 | 缺失 | 在地区名单中，没有合同记录 |

确认两份表都在，第一份未改动。第二条记录应单列公告年口径。`audit` 按助手分列最近七天的任务。当天按顺序完成示例时，Codex 和 DSH 应各有一次 `completed`，同一助手完成两次则合计为 2。`status` 的 `open` 应为空，`check` 应无告警。

### 用到自己的研究中

在真实研究目录中运行一次 `node "$tool/bin/research-memory.js" init --assistants`，跳过教学数据复制。已经用本工具初始化的库执行 `setup` 代替 `init --assistants`。已有项目指令不会被替换。输入数据和输出表需自行设置 Git 忽略规则。助手接入、手动记录及排错见[操作说明](docs/assistants.md)和[记录模板](templates/record.json)。

## 科研技能与插件

**先跑通上面的两次任务，再按需要选择工具。** 我们通常用 Codex 写程序、核对数据，用 DSH 接续制表和复查。两端都按项目指令调用 [research-memory](skills/research-memory/SKILL.md)。`init --assistants` 已将它装入项目。下面列出实际用过的辅助工具，发行包不附带这些扩展。

### 写程序和交付表格

| 技能 | 如何安装 | 交给助手的工作及应保留的依据 |
|---|---|---|
| [stata](https://github.com/dylantmoore/stata-skill/tree/main/plugins/stata/skills/stata) | 从上游取出 `plugins/stata/skills/stata` 整个目录。执行程序另需本机可用的 Stata。 | 让 Codex 编写或检查 `.do` 文件。实际运行后，记录去重键、筛选前后行数及日志。只审过代码时注明未运行。 |
| [office](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-office/README.md) | 使用带 Office 技能的 DSH 桌面版。在技能列表确认 `office` 和 `office-xlsx`，已有时免装。 | 让 DSH 用 `office-xlsx` 把两种统计并排放进新表，注明空白的含义。登记输出文件和两份来源记录。 |
| [minimax-xlsx](https://github.com/MiniMax-AI/skills/tree/main/skills/minimax-xlsx) | 从上游取出 `skills/minimax-xlsx` 整个目录，按其说明准备所用脚本的依赖。 | 复查工作表、公式和单元格。重开成品，逐行比对上表，记录发现的差异和未验证的公式。 |

**安装外部技能**时，从上游下载并审查源码，保留子目录，将表中指定的完整文件夹复制到项目的 `.agents/skills/` 下。例如最终应有 `.agents/skills/stata/SKILL.md`。重新打开项目，在新会话中请助手只读确认技能名与用途。参见 [Codex 技能目录](https://developers.openai.com/codex/skills/)和 [DSH 技能目录](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md)。记录上游版本或提交，便于重复安装。

### DSH 常用插件

下表列出我们在 DSH 中用过的插件。先核对权限和宿主版本，按需安装。命令假定已有 `dsh` 命令行，网页版可将 `desktop` 换成 `web`。QQ Bot 使用单独的 `qqbot` 配置。重新打开对应配置，在新会话检查工具是否可用。

| 插件与安装命令 | 怎么配合研究记录 |
|---|---|
| [Free Search](https://github.com/DDDMUC/dsh-free-search) · `dsh plugin --profile desktop add dsh-free-search` | 用 `advanced_search` 查公开资料。打开原文核实定义，把出处、日期和适用范围写入记录。只发送获准公开的检索词。 |
| [ModSearch](https://github.com/liustack/modsearch/blob/main/docs/dsh.md) · `dsh plugin --profile desktop add @liustack/modsearch` | 已有公开链接时，用 `read_page` 核对原文中的样本范围或指标定义，记录对应章节和网址。先核对页面读取服务会收到哪些信息。 |
| [Mneme](https://github.com/slow-stack/mneme) · `dsh plugin --profile desktop add @modusensus/dsh-mneme` | 用 `memory_search` 找过去的线索，再用项目的 `handoff`、`detail` 和源文件核实。冲突时列为待核实，保留原口径。使用前检查自动提取和外部模型设置。 |
| [Todo Reminder](https://dshmarket.com/p/Meltllsy/dsh-todo-reminder/) · `dsh plugin --profile desktop add dsh-todo-reminder` | 把“复核零值和缺失”写进记录的 `next`。需要提醒时再用 `todo_add` 设提醒、`todo_list` 核对。复查结束后单独保存研究结论。 |
| [腾讯 QQ Bot](https://github.com/tencent-connect/dsh-qqbot) · `dsh plugin --profile qqbot add @tencent-connect/dsh-qqbot` | 按上游说明连接机器人。先查交付版次，核对文件与收件人。仅在明确授权后用 `qqbot_send_file` 发送脱敏成品。 |

两个检索插件可以按需选用。若同时安装，请检查当前搜索服务商。联网检索和发送文件都需要单独配置与授权，保存本地研究记录不会触发这些操作。

**试一次制表交接。** 完成上面的两次统计后，给已启用表格技能的助手发送这段话。

> 请根据两份已保存的统计另建 comparison.xlsx，保留原表。每区一行，列出签约年和公告年的数量，0 写数值，缺失留空并说明原因。重开文件逐格核对，报告两份上游依据。

助手应在 `begin` 后用 `reserve` 登记输入和新文件，保存时用 `depends` 引用核实过的两条记录，并在 `files` 登记成品。插件不会代办 `finish`，也不会自动把自己的记忆或待办写进研究库。

```powershell
node .research-memory/tool/bin/research-memory.js detail 3
node .research-memory/tool/bin/research-memory.js impact 1
node .research-memory/tool/bin/research-memory.js impact 2
node .research-memory/tool/bin/research-memory.js check
```

第 3 条记录应列出工作簿。两次 `impact` 的 `downstream` 都应包含第 3 条记录，`alerts` 应为 0。编号只适用于按顺序操作的全新教学库。

## 研究版本如何维护

| 我想知道 | 使用的命令 |
|---|---|
| 当前使用哪个口径 | `project 主题` / `detail 编号` |
| 同一事项经历过哪些修订 | `history 编号` |
| 旧笔记里写着 v1，如何查原文 | `detail v1` 或 `detail ID-000001`，均指内部记录 1 |
| 找回教学案例中最初的分组口径 | `edition 企业分类 分组 1` |
| 上游修订可能影响哪些成果 | `impact 编号` |
| 给一条记录起可读名称 | `tag "论文初稿 1.0" 2` |
| 连同已登记的上游文件一起保存 | `freeze "投稿版 1.0" 2` |
| 取回该版本到新目录 | `export "投稿版 1.0" restored` |

日常用**成果名 · 第几版 · 用途**交流。教学案例中，“分组”和“表一”首次登记都为第1版。表一引用分组，不会使分组增加版次。修订分组后，分组成为第2版，原表一仍是第1版，工具提示待复核。复算并登记修订后，表一才成为第2版。

版次按项目内的主题和事项分别计算。补充依据或更改说明也会形成修订，重复提交相同记录不会增加版次。内部编号依旧唯一且递增，`previous` 和 `depends` 使用记录的数字 `id`。保留旧编号可以复核当时实际引用的来源。

启用[私有 GitHub 同步](docs/cli.md)后，进度页、规则页和每项详细档案会一起核对。档案只用已审核的分享文字展示上游，来源文件和本机索引留在本地。助手遇到并发更新会先读取变化。核对失败时，`check` 持续提示待处理。

`tag` 是不可改绑的名称。需要保留当时文件内容时，使用 `freeze`。冻结只覆盖明确登记的文件，不能自动推断脚本依赖、数据库快照、外部服务或计算环境。

## 使用边界

- 助手需要加载[项目规则](docs/assistants.md)并执行命令。安装工具本身不会让模型自动工作。
- 审计只检查任务回执和已接入的写入信号。不会读取聊天记录。缺少信号时，不能证明没有漏记。
- 共用同一台机器上的一个目录。多人跨设备实时编辑没有经过验证。请勿把运行中的 SQLite 库放入多人同步目录。
- 本地数据库和冻结文件没有加密。打包源码和发布研究成果前请阅读[隐私说明](SECURITY.md)。
- 已在 Windows 进行本地测试。其他系统与真实助手验收状态见[发布说明](docs/release.md)。反馈问题前请阅读[贡献指南](CONTRIBUTING.md)。

## 许可证

本项目采用 [MIT License](LICENSE)。复制或分发本软件及其实质性部分时，请保留原版权声明与许可文本。
