# 命令与记录约定

除 locate 外，在研究项目根目录运行命令。输出为 JSON，帮助和版本查询除外。以下省略 `research-memory` 前缀。项目名、事项名、标签使用文字、数字、空格、点、短横线或下划线。路径统一使用正斜线。

## 项目定位与写入权限

- `register NAME [ALIAS...]` 自愿登记本机项目。不会扫描磁盘、覆盖不同登记或自动接入远端。详见[跨目录接续](assistants.md#从其他目录接续)。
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

## 可选的 GitHub 实验功能

准备已登录 GitHub CLI 的环境和一个**已有初始提交的私有仓库**。默认使用默认分支下的 `research-memory/` 目录。多个项目共用仓库时，为每个项目分配独立子目录，例如 `connect OWNER/REPO StudyA` 仅管理 `research-memory/StudyA/`。目录名以英文字母或数字开头，只含英文字母、数字、短横线或下划线，最长 50 字符，保留 items。子目录不隔离仓库的读者权限。先在无敏感内容的仓库验证。没有 GitHub CLI 也可以运行 preview。

1. 针对需要分享的事项，单独填写 `share`。必填 title、summary、rule，可选 scope、method、check、change、next。每项最多 300 个字符。不要粘贴本地原文。默认值 null 只保留本地记录。
2. 执行 `preview`。核对生成的进度页、规则页及逐项档案。只有明确填写的共享字段、版本号、用途、已共享引用编号和风险标记进入文档。
3. 执行 `connect OWNER/REPO`，核对目标。执行 `sync APPROVAL`，将 APPROVAL 替换成 preview 返回的校验值。仅在明确同意未来自动提交时添加 `--auto`。此后 finish 和 daily 可以同步其他已登记的共享内容。
4. `disconnect` 解除本机绑定，保留远端内容和已有提交。需要重新绑定时只接管与本地核验记录一致的文档。远端文件被独立修改、删除或仓库可见性变化时暂停。

更新共享事项会从远端当前目录移除同一事项已被取代的旧详情页。修订时明确写 `share: null` 会在下一次同步移除该事项的共享内容。历史提交仍然可见。离线参数只影响本次调用，不能关闭另一个定时任务。自动模式不逐次要求人工批准，敏感项目应保持关闭。

### 本地保存和联网分开执行

明确允许自动同步且已启用 `--auto` 时，可将带有已审核摘要的任务用 `finish TASK AGENT - --defer-sync` 结清。本次命令不联网。回执 `deferred: true` 表示本地保存，仍要在获准联网后执行 `sync auto` 或由已配置的 `daily` 核对。工具不会创建计划任务。同步对象是执行时的现行共享内容。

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

已明确开启私库自动同步时，finish 加 --defer-sync 会在本地事务内记录首条摘要的到期时间。可自行安排每隔数分钟从项目目录运行 sync-due。无队列或未到期时不联网。30 分钟后核对绑定和摘要指纹，内容变化、远端冲突或失败回执会阻止继续自动发送。核实后按 preview 和 sync 的正常流程处理。普通自动同步、手动同步和联网 daily 可以提前发送整个批次。取消绑定会清除该绑定的排队状态。不要用延后模式保存禁止上传的材料。

