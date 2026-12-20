# Research Memory

**换一个会话，仍然找得到上一次用的数据、口径和结果。**

[English](README_EN.md) · [三组教学案例](examples/README.md) · [接入 AI 助手](docs/assistants.md) · [科研技能与插件](#科研技能与插件) · [开源维护功能清单](#开源维护功能清单) · [命令参考](docs/cli.md) · [数据安全](SECURITY.md)

Research Memory 为每个研究项目保留一份本地记录。数据修订时，它列出需要复核的表格。论文投稿时，它把指定版本及其登记的上游文件保存下来。研究者和能使用命令行的 AI 助手可以共用同一个项目目录。

**0.1.0-rc.4 · 发布候选版** · [MIT 许可证](LICENSE) · [第一次使用](#第一次让-ai-维护研究记录) · [升级已有项目](docs/release.md#升级已有项目)

需要 Node.js 24.14 或更高版本。没有第三方运行时依赖。默认离线，可单独使用。GitHub 同步为可选实验功能。

## 协作实录｜Codex 和 DSH 并行研究，三项成果都保留了

DSH 正在比较两个时期的数据，Codex 先完成了缺失值核查。**DSH 在保存前发现项目记录有更新，主动读了 Codex 的核查结果，再提交自己的分析。** 研究者没有在两个会话之间转发结果。

| 从 DSH 开始算起 | 同一项目里发生了什么 |
|---|---|
| 开始时 | DSH 读取已有口径，开始跨期比较。Codex 正在逐项核查缺失记录。 |
| 约 8 分钟后 | Codex 保存了核查结果。 |
| DSH 提交前 | DSH 检查任务状态，发现自己读过的记录已过期，刷新并复核新增内容。 |
| 约 16 分钟后 | 研究者确认同步，DSH 保存跨期分析，随后核对了私有 GitHub 仓库中的进度、规则和详细档案。 |
| 约 24 分钟后 | Codex 又提交了数据补充结果。三项成果均可单独查阅。 |

这次真实协作发生在个人研究版，案例已脱敏。开源版在 `begin` 时记下同一主题的版本。如果另一位助手先提交了更新，`finish` 会暂停保存，助手可用 `refresh` 读取变化，判断是否需要重算。这个检查保护的是研究记录，两个助手仍应分别保存各自的工作文件。

[查看任务与刷新命令](docs/cli.md#任务和检索) · [让两个助手接续同一项目](docs/assistants.md)

### 从上次停下的地方继续

| 研究者想知道什么 | 助手怎样核对 |
|---|---|
| 上次做到了哪一步？ | 用 `handoff 主题` 查进展、规则、文件、复核提示和并行任务。开始可写任务时，`begin` 自动返回摘要。 |
| 现在能改这份表吗？ | 读写前用 `reserve` 登记文件。同一库内允许多人读取，出现写入冲突时暂停。未登记的外部程序仍能修改文件。 |
| 为什么样本量变了？ | 用 `diff 新编号` 对比口径、文件和引用。若已记录同单位同范围的样本量，工具计算净变化并列出仍引用旧版的成果。具体进出原因须按主键核实。 |

[查看读写登记示例](docs/cli.md#文件读写与版本比较)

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
    G -.-> H["个人 GitHub 私有研究仓库"]
    style M fill:#e1f2ee,stroke:#177562,color:#123e35
    style G fill:#fff3da,stroke:#ad6b04,color:#674200
```

本地库位于研究项目下的 `.research-memory/`。每个助手在这里登记任务、读取有效版本、保存变更。Markdown 便于阅读，SQLite 保留版本和任务记录。只有主动配置远端并确认共享内容后，才会向指定私有仓库提交摘要。

从其他目录继续研究时，可[登记项目名并配置全局查询](docs/assistants.md#从其他目录接续)。助手可按名称找到项目，在登记任务前检查工作目录和写入权限。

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
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.1.0-rc.4.tgz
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

应看到版本 `0.1.0-rc.4`、`instructions: created`、`current: 0` 和空的 `open`。项目内已有 `AGENTS.md`、助手说明、本地工具和空库。保留 Node.js 即可独立运行。出现 `merge-required` 时，先按提示合并原有指令。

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

安装前查看插件权限和宿主版本要求。下表命令适用于已有 `dsh` 命令行的桌面配置，使用网页版时将 `desktop` 换成 `web`。按需执行一行，重新打开对应配置，在新会话检查列出的工具是否可用。

| 插件与安装命令 | 怎么配合研究记录 |
|---|---|
| [Free Search](https://github.com/DDDMUC/dsh-free-search) · `dsh plugin --profile desktop add dsh-free-search` | 用 `advanced_search` 查公开资料。打开原文核实定义，把出处、日期和适用范围写入记录。只发送获准公开的检索词。 |
| [Mneme](https://github.com/slow-stack/mneme) · `dsh plugin --profile desktop add @modusensus/dsh-mneme` | 用 `memory_search` 找过去的线索，再用项目的 `handoff`、`detail` 和源文件核实。冲突时列为待核实，保留原口径。使用前检查自动提取和外部模型设置。 |
| [Todo Reminder](https://dshmarket.com/p/Meltllsy/dsh-todo-reminder/) · `dsh plugin --profile desktop add dsh-todo-reminder` | 把“复核零值和缺失”写进记录的 `next`。需要提醒时再用 `todo_add` 设提醒、`todo_list` 核对。复查结束后单独保存研究结论。 |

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
