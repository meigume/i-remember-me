# 命令与记录约定

## 1.1.0 集中版 · Shared CLI

下列命令使用安装返回的 CLI。身份与技能接入见[助手说明](assistants.md)。

| 命令 | 作用与限制 |
| --- | --- |
| `hub check-sources -` | 输入包含 files 以及拟提交的 localSummary 或 share 的 JSON。文件用相对路径，摘要单位用“每小时几篇”等文字。只读预检，finish 再核验。 |
| `hub audit` | unfinishedWrites 列出已声明写入或已有信号但未结清的任务。unmatched 表示无任务的信号。未登记、未发送信号的操作不可见。 |
| `hub graph ID` | 以指定成果为终点返回 Mermaid 依赖图，含本地事项名和助手名。仅在本机渲染。下游另用 impact。 |
| `hub sync-status` | 不联网。waiting 等待合并，due 可以执行 sync-due。verify-first 先查远端结果，review-remote 先检查 pull 回执，review-local 重新核对本地摘要。 |

DECISIONS.md 在 8 MiB 内且旧内容逐字节完整时，分段追加可标为 appendOnly。先核对补充内容和受影响结果。只有旧口径不变时才给 review-source 的 unchanged 回执增加 `"appendOnly":true`。修改、撤销和证据不足继续提示。仅追加文字也可能更正结论。

失败后保留本地结果。核实远端仓库、分支、受管页面与最后一次提交，检查 `hub preview`，确认内容后才可手动执行 `hub sync APPROVAL`。若远端有独立修改，按下文 pull 流程处理。不要重复 finish。未核验的提交不会由后台盲目重发。

**English.** Pipe a JSON object with project-relative files to check-sources. Review the exact append and all affected results before recording an unchanged decision. Audit covers declared activity only. Render graph locally because it includes private labels. Use sync-status offline. For an uncertain commit, inspect the private branch and managed files, review preview again, then sync with the explicit approval digest. Reconcile independent edits via pull. Never repeat a closed task.

## 复核来源变化

执行 `check`，按 risks 中的记录编号、文件名及新摘要核对原件、处理规则、结果和下游。确认统计口径不变后，执行 `review-source AGENT INPUT.json`。集中安装在命令前加 `hub`。输入含 id（当前记录编号）、file（登记的相对路径）、sha（本次检查给出的完整摘要）、outcome 和 reason（复核依据）。口径不变用 `unchanged`，复算条件变化但历史结论仍适用时用 `limited`。统计规则改变时修订研究记录，证据不足时保留警告。

用 `source-reviews` 查看本地历史，`check` 的 reviewed 只列当前命中的回执。重复登记相同判断不新增记录。再次变更、文件缺失和不可读取会重新提示。回执保存在本地数据库，不上传说明，不改原始指纹、依赖或冻结要求。复核后执行 `build` 刷新可读页面，私库仍按原有授权同步。

## 集中模式

每次从主目录 .i-remember-me/config.json 读取 cli。使用 `node "$tool" hub 命令`，其中 $tool 指向核准的 cli。用 `register 主题 别名` 添加别名，或首次在研究目录执行 `begin Codex 主题` 自动登记。用 `locate 别名` 获取 directory，规范名称为 name。在该目录执行 handoff、begin、reserve、finish、check。每项任务绑定其登记目录。同一文件名在不同项目中独立。保持主题名稳定，不支持自动搬迁。

完整记录在 memory 下的 records.sqlite 和 views，个人规范存于 preferences.md。library 是第二个独立文件夹。更改配置前备份，privateTopics 数组列出禁止远端分享的确切主题名。默认省略 share，明确指定本机摘要才填 localSummary。经核准分享时使用带 title、summary、rule 的 share，避免包含原始行、路径和个人信息。绑定私有库前另行确认。可先在 GitHub 新建含 README 的私有仓库。核对 `hub connect OWNER/REPO` 返回的目标，`hub preview` 检查所有内容，`hub sync APPROVAL --auto` 只在批准后开启。普通摘要合并 30 分钟，下一次允许联网时执行 `hub sync-due`。delivery 阶段即时同步。远端变动先 pull 审阅，勿强制覆盖。仅自动接收本程序管理的字段，未实现自由编辑双向合并。

下文若出现旧版 init、setup、项目内工具路径、freeze、restore 或不带 hub 的命令均指独立兼容模式。集中模式按首页使用 install 和 recover。

## 科研知识库

在新目录中执行 `init --library --assistants`，只用基础记忆时执行 `init --assistants`。两种模式共用同一套研究记录。`status` 的 `library` 给出入口。每次结清后按当前有效记录生成知识库，未变化的页面保留原文件。文件在外部改变时先 `check` 再 `build`。生成页如有手工编辑，先另存改动，再移走冲突页后重建。

用 `tags` 分类，支持多选。无分类时归入研究项目。保存时写明 `summary`、`rule` 和 `next`，用 `files` 登记来源，用 `depends` 登记当前上游编号。按同一主题和事项修订时传 `previous` 并保留有效分类和引用。内容相同不会增加研究版本。

| 标签 | 建议记录 |
|---|---|
| 论文精读 | 每篇一项，事项名是图中短标题，注明定位原文的依据 |
| 文献脉络 | 证据如何互补或冲突，不能推出什么 |
| 研究想法 | 待验证的假设、替代解释和检查计划 |
| 研究项目 | 当前结果、限制与下一步 |
| 数据资源 | 观察单位、范围、处理规则和验证结果 |

第六栏图谱从精读自动生成。只有人工或助手逐项核对证据后才能加 `已核关系`。例如在同一教学库中确认 1、2 对应两篇精读后，可以将以下内容交给 `finish`。两篇的编号以实际回执为准。

```json
{"item":"互补证据","previous":0,"tags":["文献脉络","已核关系"],"depends":[1,2],"summary":"共同讨论检索用时","rule":"甲文第 1 节与乙文第 2 节测量不同结果，无法推断因果。","localOnly":true}
```

图谱不根据关键词连线。上游被替换或文件检查异常时，受影响关系暂停展示，详情仍可查。修订后先 `impact` 核对下游，逐项确认再修订依赖。无向边只表示已登记的关系，图下有普通链接。模板见[知识库首页](../templates/library/README.md)。

知识库只在本地生成。私库沿用 `preview` 及原有授权流程，只接收单独填写的 `share` 摘要，未获准的记录不得共享。不要将整个目录推送到 Git。

除 locate 外，在研究项目根目录运行命令。输出为 JSON，帮助和版本查询除外。以下省略 `research-memory` 前缀。项目名、事项名、标签使用文字、数字、空格、点、短横线或下划线。路径统一使用正斜线。

## 项目定位与写入权限

- `init --assistants` 默认登记文件夹名，可用 `--name NAME` 指定名称，或用 `--no-index` 跳过。`register NAME [ALIAS...]` 可手动登记。重名时不自动选择。`begin AGENT TOPIC --root ROOT` 在登记前核对绝对路径，预检共享记忆和配套资料库。详见[跨目录接续](assistants.md#从其他目录接续)。
- `locate NAME` 只读精确匹配名称或别名，忽略大小写。found 表示唯一可读，missing 表示未登记，ambiguous 表示需要消除歧义，unavailable 表示已登记但无法验证。
- `preflight [ROOT]` 检查实际工作目录。在项目根目录、记忆目录及现有视图目录独占创建并清除探针文件，打开数据库并回滚空写事务。失败退出码为 2。begin 在登记前也会执行检查。预检只反映当前进程的本地权限，无法保证后续文件覆盖、助手单次审批或网络权限。

## 本地另存数据

先确认项目根目录、工具来源及数据处理范围。计划中 `read` 为现有输入，`write` 为尚不存在的新文件，均为相对路径。支持 CSV、TSV、XLSX、DTA、SAV、Parquet、Feather、RDS 和 JSON。请先用只读查询核对主题和已有事项。以下示例用于已有教学数据且首次建立该事项的项目，分步执行。

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$tool = '.research-memory/tool/bin/research-memory.js'
@{read=@('teaching.json');write=@('areas.json')} | ConvertTo-Json -Compress | node $tool start-local DSH 教学 -
```

成功后核对 `task`、`recent`、`others`、`reservation.checked`。预检只创建并清除本次的探针，任务和文件登记同一事务提交。冲突时不留下新任务。助手按清单读入教学数据，将地区名单独占新建为 `areas.json`，回读确认。用实际任务号代入 `$task`。

```powershell
@{item='地区名单';previous=0;summary='已核对教学地区名单';rule='保留全部地区';files=@('teaching.json','areas.json')} | ConvertTo-Json -Compress | node $tool finish-local $task DSH -
```

如获准在本机保留脱敏摘要且已启用配套资料库，在上方登记清单中加入 `summary='local'`，结清对象加入 `localSummary=@{title='地区核查';summary='已核对';rule='保留全部地区'}` 并用 `ConvertTo-Json -Depth 6 -Compress`。漏填摘要会阻止结清。标准流程也可使用 localSummary 和 --offline。核对 delivery.memory、delivery.summary、delivery.remote 和 check。`library/local` 每版独立，工具的远端预览不会包含这些页面；请勿手动提交目录。本机摘要缺失可用 build 重建，独立修改需先复核。

结清时在一个事务内记录成果信号、修订及文件，释放登记后更新视图。若登记失败，不写入本次信号。视图生成失败时先查 `status`，已结清只修复视图。无成果时用 `finish 任务号 DSH unchanged --offline`。此流程不上传摘要，不提供覆盖、删除或执行脚本的接口。文件登记只协调参与的助手，无法阻止外部进程改写数据。其他任务使用下节流程。

## 任务和检索

| 命令 | 用途 |
|---|---|
| `init` | 只在新项目执行一次。创建本地隐藏目录并在目录内写入 Git 忽略规则 |
| `init --assistants` | 初始化并安装项目内工具、助手说明和项目指令。已有指令保留 |
| `setup` | 在已初始化或从备份恢复的项目内接入助手。遇到不同的工具文件停止，遇到不同的 AGENTS.md 提示人工合并 |
| `status` | 查看未结任务、标签、冻结清单和最近巡检状态 |
| `begin AGENT TOPIC [FOCUS]` | 登记任务并返回交接摘要、基准和经验。可给出关键词，优先展示匹配成果 |
| `handoff TOPIC [FOCUS]` | 只读查看至多四项成果、依据、并行任务、复核提示和下一步 |
| `diff [OLD_ID] NEW_ID` | 比较同一事项的两个版本，省略旧编号则取上一版。修订成功后 finish 也会返回 diff |
| `reserve TASK AGENT PLAN` | 读写前登记文件，PLAN 为相对 JSON 路径或标准输入 `-` |
| `release TASK AGENT` | 释放自己未结任务的所有登记。成功 finish 也会释放 |
| `project TOPIC` | 查看该主题的全部有效事项及来源风险 |
| `search WORDS` | 按主题、事项、标签、正文与经验查找最多五项 |
| `detail ID` / `history ID` | 查看指定记录的完整内容或同一事项的修订链。这里和 impact 均接受 1、v1、ID-000001 三种记录编号写法。写入、任务号及版次仍使用数字 |
| `edition TOPIC ITEM NUMBER` | 按主题、事项和从 1 起算的版次读取原文。与 detail 返回相同记录。修订前须另查现行 ID |
| `impact ID` | 列出当前直接和间接下游。共用文件的事项另列，实际影响需要研究者核查 |
| `refresh TASK AGENT BASELINE` | 先核对本主题，使用旧基准读取变更。再次判断应当使用的 previous 与 depends |
| `finish TASK AGENT INPUT [--offline\|--defer-sync]` | INPUT 为相对路径、标准输入 `-` 或 `unchanged`。每个任务结清一个事项。只读和讨论不登记 |
| `build` | 从库重建当前 Markdown 索引，检测到手工修改则停止。先另存手工内容并移走冲突页，再重建 |
| `signal AGENT TOPIC` / `audit` | 登记一次已发生的写入信号，或查看近七天信号、任务和更早的未结任务 |

记录中的 `edition` 为同一主题、同一事项的版次。每次修订引用上一条记录的 `id`。回执的 `version` 保留内部编号，`record.edition` 用于展示。任务号与基准也独立于版次。旧库直接读取，无需为改名重新提交。查看旧成果的 `impact` 时，upstream 给出当时的直接引用，downstream 给出当前仍依赖它的成果。

## 文件读写与版本比较

在同一研究目录内，两个助手分别用 begin 返回的任务号和自己的助手名登记计划。例子中的 `$taskId` 和 `$agent` 取自当前任务，输入文件必须存在。使用 PowerShell 时执行以下命令。

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
@{read=@('data/annual.csv');write=@('results/summary.csv')} |
    ConvertTo-Json -Compress | node .research-memory/tool/bin/research-memory.js reserve $taskId $agent -
if ($LASTEXITCODE) { throw '请先解决冲突或权限问题' }
```

同库跨主题检查，路径按大小写不敏感方式比较。每类最多 50 个文件。可追加登记，已登记的写入不会降为读取。多方可读，一方写入时其他任务不能再登记读写同一文件。一批申请有冲突时整批撤销，保留之前成功的登记。等对方结清或改用独立文件后再申请。中断后核实原任务再释放，不能按时间猜测任务已结束。此机制只协调已登记的任务，仍需保护原件并检查外部改动。

比较时可用 `diff 1 3`。工具列出规则及文件变化、样本净变化与仍使用旧依据的成果，包括通过历史中间表引用的下游。复算前核实变更范围及实际使用的字段。

## 一条完整记录

```json
{
  "item": "年度采购表",
  "previous": 0,
  "summary": "完成年度筛选并保留缺失原因。",
  "rule": "按签约年份和合同编号去重。",
  "stage": "trial",
  "next": "核实跨年公告。",
  "tags": ["覆盖", "去重"],
  "lesson": "先核实披露范围，再解释零值。",
  "files": ["data/annual.csv", "code/build.py"],
  "sample": {"count": 120, "unit": "合同", "scope": "教学年度样本"},
  "depends": [],
  "share": null
}
```

输入只允许上面这些字段。请自行准备实际存在的来源文件。首次登记时传数字 0，修订时传该主题下**同名事项**的现行 ID。相同内容和指纹不会追加版本。每次提交是一条完整记录。删去可选字段会使新版本不再包含它们。平行方案使用不同事项名。用途可选 current、parallel、trial、delivery、history。任何用途均按每个事项最后一次提交展示，历史用途不自动变成现行用途。

`files` 是相对项目根目录的普通文件，拒绝绝对路径、隐藏目录与链接。支持的后缀见 [files.js](../src/files.js)。`depends` 是可用上游编号的数组。最多登记各 50 项。校验使用全文件 SHA-256，大文件会增加耗时。文件移动、缺失、不可读或内容变化均需要重新核查。工具无法从缺失的挂载点推断文件是否已删除。

`sample` 仅在本地使用。每次用实际核验的非负整数填写 count，单位和范围须明确，未核实就省略。仅当两次 unit 和 scope 完全一致时才计算净差。总数不变仍可能有成员进出。该字段不进入共享摘要。

## 冻结和恢复

| 命令 | 行为 |
|---|---|
| `tag LABEL ID` | 固定一个只指向单条记录的名称 |
| `freeze LABEL ID...` | 按明确指定的名称冻结现行、交付或平行主成果。上游保留原用途，包含试算或历史口径时先核实。拒绝过期引用、来源变动及空文件集 |
| `verify LABEL` | 核验冻结清单和全部文件 |
| `export LABEL NEW_DIR` | 在新的项目子目录还原冻结文件，沿用相对路径 |
| `backup` | 在本地 backups 目录创建 SQLite 快照，核验并复制已冻结文件，输出备份号 |
| `restore BACKUP_ID NEW_DIR` | 从原工作区恢复到新的子目录。恢复后的远端连接默认关闭 |
| `check` | 检查版本链、文件、上游、过期任务、冻结档案、本地待同步状态和未关联信号 |
| `daily [--offline]` | 重建视图、执行检查，每七天备份一次。仅在已启用自动同步且未加离线参数时联网 |

恢复命令不覆盖既有目录。普通活跃文件只有指纹，需要单独备份。如果整台设备丢失，同机备份也会丢失。将备份复制到受保护的独立存储，再做一次恢复演练。恢复时将完整备份目录放在新工作区的 `.research-memory/backups/` 下运行 restore，进入恢复目录后执行 build 和 check。

## 提交前安全检查

在已初始化项目根目录运行 `safety`。默认离线，报告当前仅本地事项、含分享摘要的事项、同步绑定和自动同步状态。`shared` 不能证明已上传。命令不调整权限或 Git 设置。

Git 可用时，按当前目录内登记文件、记忆目录和常见资料扩展名统计已跟踪和未忽略的候选文件。忽略项不进入未跟踪计数。请单独核对历史提交、上级目录、文件内容、插件及模型权限。零条告警不能证明零泄露。

`remotes` 对应 Git 推送目标，`destination` 对应记忆同步绑定。`unchecked` 表示尚未查询。仅在同意发送仓库名称且已配置 GitHub CLI 时运行 `safety --github`。只有明确返回 `private` 才能确认当时的私有状态。`unknown` 包括地址不支持、访问失败或身份不符。检查不会上传研究文件。

## 私库接入

本地模式不需要 GitHub。要同步时，请在 GitHub 创建私有仓库，选择添加 README。安装 GitHub CLI，使用 `gh auth login` 在本机登录。在研究目录打开 PowerShell，将 OWNER/REPO 换成自己的仓库，逐步执行。

```powershell
$m = ".research-memory/tool/bin/research-memory.js"
node $m status
node $m preview
node $m connect OWNER/REPO
```

核对仓库、每一页正文与类别。将下面的 APPROVAL 换成刚刚审核的 preview 输出中的 approval 值，运行 `node $m sync APPROVAL`。只有同意后续自动提交获准的摘要时，才改为 `node $m sync APPROVAL --auto`。核对 verified、head 并打开私库中的 research-memory/README.md。撤销绑定用 `node $m disconnect`。`finish-local` 始终只做本地登记。

**Private sync.** Create a private repository with an initial README and sign in using GitHub CLI. Replace OWNER/REPO above. Review all pages and the destination. Run `node $m sync APPROVAL` with the reviewed preview hash. Add `--auto` only if you approve future automatic commits of shared notes. Use `disconnect` to unbind. The local library mirrors managed summaries, not the whole remote repository.

`library/` 保存远端受管目录的本地副本，不含 Git 历史、原始资料或任意额外文件。每次结清按已批准字段更新。分享还会显示栏目分类、已核关系、版本、用途、复核标志和可见引用。完整内容位于 `.research-memory/views/`。不要手改生成页。`check` 提示 mirrorConflict 时先另存手工修改，核对依据并恢复受管页面后再 build。

### 协作者独立修改时

远端与已核验基准不一致时会阻止提交。执行 `node $m pull` 检查上次已同步的页面。检测到改动后暂停自动提交，并将差异保存到本地 incoming 文件。只把文件当作待核对资料。不会自动导入陌生页面或替你决定如何合并。

核对修改与原始依据，按正常流程修订本地事项。重新 preview 并取得明确授权后，执行 `node $m sync APPROVAL --reviewed-remote REVIEW`。两个值分别来自新预览和 pull。该命令用已审本地页面更新远端，包含被替代页面的移除。若远端再次变化，请重新拉取。恢复自动提交需另行授权。

If a collaborator edits a tracked page, run `pull` to save the incoming changes locally. Review the evidence and revise the local record first. After explicit review of both versions, `sync APPROVAL --reviewed-remote REVIEW` commits the reviewed local pages. Pull again if the remote head changes. It never silently merges edits.

### 同步范围

准备已登录 GitHub CLI 的环境和一个**已有初始提交的私有仓库**。默认使用默认分支下的 `research-memory/` 目录。多个项目共用仓库时，为每个项目分配独立子目录，例如 `connect OWNER/REPO StudyA` 仅管理 `research-memory/StudyA/`。目录名以英文字母或数字开头，只含英文字母、数字、短横线或下划线，最长 50 字符，保留 items。子目录不隔离仓库的读者权限。先在无敏感内容的仓库验证。没有 GitHub CLI 也可以运行 preview。

1. 针对需要分享的事项，单独填写 `share`。必填 title、summary、rule，可选 scope、method、check、change、next。每项最多 300 个字符。不要粘贴本地原文。默认值 null 只保留本地记录。
2. 执行 `preview`。核对生成的进度页、规则页及逐项档案。只有明确填写的共享字段、版本号、用途、已共享引用编号和风险标记进入文档。
3. 执行 `connect OWNER/REPO`，核对目标。执行 `sync APPROVAL`，将 APPROVAL 替换成 preview 返回的校验值。仅在明确同意未来自动提交时添加 `--auto`。此后 finish 和 daily 可以同步其他已登记的共享内容。
4. `disconnect` 解除本机绑定，保留远端内容和已有提交。需要重新绑定时只接管与本地核验记录一致的文档。远端文件被独立修改、删除或仓库可见性变化时暂停。

更新共享事项会从远端当前目录移除同一事项已被取代的旧详情页。修订时明确写 `share: null` 会在下一次同步移除该事项的共享内容。历史提交仍然可见。离线参数只影响本次调用，不能关闭另一个定时任务。自动模式不逐次要求人工批准，敏感项目应保持关闭。

### 本地保存和联网分开执行

明确允许自动同步且已启用 `--auto` 时，可将带有已审核摘要的任务用 `finish TASK AGENT - --defer-sync` 结清。本次命令不联网。回执 `deferred: true` 表示本地保存，仍要在获准联网后执行 `sync-due` 或由已配置的联网巡检核对。默认不创建计划任务。同步对象是执行时的现行共享内容。

用户禁止同步时，使用 `--offline` 并且不附共享摘要。不要用延后提交替代拒绝。若还要求保留远端原文，使用独立本地事项，避免覆盖原共享事项。

### 如何判断同步成功

查看 `status` 的 `github.lastVerified`，这是最近一次成功回读的提交。同步报错后，`github.verificationFailed` 会标记为 true。即使本地摘要没有变化，`check` 仍会显示 `pending: true`，直到下一次成功回读。离线检查无法发现尚未尝试核对的远端变化。

临时网络故障下，读取请求最多尝试三次。工具不会直接重发写入请求。中断后先检查目标分支和远端文档，确认预览仍然合适，再运行 `sync APPROVAL`。若已启用自动模式，也可运行 `sync auto`。已有提交与待提交内容一致时，不会重复提交。遇到他人修改，请保留原文并与修改者核实，避免直接覆盖。

## 退出码

- 0 表示命令完成。
- 1 表示校验、权限或运行失败。先看 status，尤其在请求中断时。
- 2 表示 check 或 daily 发现待处理事项。
- 3 表示 finish 已在本地结清，后续视图或远端核验失败。核实状态后重建视图、预览和重试同步，不重复提交同一任务。

## 延后批次

普通任务可从标准输入运行 `record-local TASK AGENT -`。命令只保存本地记录并检查交付回执，不发起网络请求。没有新成果时用 `record-local TASK AGENT unchanged`。仅在项目已授权自动同步且本次明确给出核准的 share 摘要时才排队。未授权时拒绝带 share 的提交。查看 delivery 区分本地回读、摘要排队和远端核验。专门通过 start-local 登记的文件任务仍用 finish-local。

已明确开启私库自动同步时，finish 加 --defer-sync 会在本地事务内记录首条摘要的到期时间。可自行安排每隔数分钟从项目目录运行 sync-due。无队列或未到期时不联网。30 分钟后核对绑定和摘要指纹，内容变化、远端冲突或失败回执会阻止继续自动发送。核实后按 preview 和 sync 的正常流程处理。普通自动同步、手动同步和联网 daily 可以提前发送整个批次。取消绑定会清除该绑定的排队状态。不要用延后模式保存禁止上传的材料。

