# 让助手使用同一份研究库

## 集中版接入 · Connect a client

三个内置名称为 Codex、DSH、Antigravity，权限由各客户端独立控制。下列命令在共享配置建立后执行。用安装回执的 cli 作为 $tool，把 $skills 指向客户端实际支持的全局 skills 目录。安装或核对每个目录一次，共用目录无需重复安装。不要覆盖自定义技能。

```powershell
node $tool hub skills $skills
node $tool hub assistant Antigravity link $skills
node $tool hub assistants
```

在 Antigravity 的持久指令中加入下段，写入已核实的入口位置。对其余助手替换身份。若客户端只支持项目说明，请将同一段加入受信任的项目指令。

> 我以 Antigravity 身份工作。接续研究时先读 research-memory 与 project-memory。用安装回执中的 CLI 执行 hub locate 主题，唯一命中后进入对应目录。只读用 hub handoff 正式主题。写入先 hub begin Antigravity 正式主题，按返回值核对规则和依赖，再 reserve。保存时使用本人身份，默认离线，核对版本和摘要。遇到并发变化先 refresh，冲突暂停。禁止擅自联网或上传。

新增助手用 `hub assistant Reader enable`，按上例关联两个技能，开新会话只给项目别名，核对定位结果、上游和回执。用 `hub assistant Reader disable` 停用前须结清任务，旧成果保留。名称只表示归属。matched 仅证明登记目录里两份技能与本版一致，unlinked 未登记路径，customized 表示内容不同，unavailable 表示无法核实。不会扫描未指定目录或读取聊天。

**English.** Use the CLI returned by install. Point $skills to a trusted global skills directory supported by the client. Install once per directory, then link each identity. Add a persistent instruction to Antigravity to read both skills, run hub locate with the project alias, enter the unique directory and use the canonical topic. Use handoff for read-only requests. For writes, begin under its own name, reserve files, check upstream records, finish offline and verify the receipt. Stop on conflict. Register another name with `hub assistant Reader enable`, link it and test in a fresh session. Disable only after closing tasks. A matched pair of files does not prove the client loaded them. Names are attribution only. No desktop or conversation scan is performed.

## 集中版

先按首页建立两个目录。每个助手在其支持的全局技能目录安装一次，共享同一技能目录时只需安装一次。遇已有同名技能请先比对差异，保留定制，切勿自动替换。在全局指令中加入以下约定，重开会话。

> 研究、阅读、想法整理和接续时先读 project-memory 与 research-memory。读取用户主目录下 .i-remember-me/config.json，确认程序来源，使用 node "配置中的 cli" hub locate "研究名称"。仅采纳唯一命中。读取 status 和 preferences，原有项目按返回的目录和名称工作。只读不写，敏感操作保留审批。结清后核对完整记录、获准摘要和远端状态。不要在每个项目重复初始化。

技能发现和审批由客户端控制。以下项目内安装、索引脚本和 setup 为旧版兼容说明，集中模式不使用。

## 与 DSH Less Thinking 配合

新建项目后检查根目录 AGENTS.md 中是否出现“普通故障”和“研究接续”。已有项目按下文升级，保留自己的指令。可先阅读 [DSH Less Thinking 的配套规则](https://github.com/meigume/dsh-lessthinking)（`prompts/RULES.md`），无需安装插件。

在可选的[限次插件](https://github.com/meigume/dsh-lessthinking)（`plugin/README.md`）中，实测“DSH 同步报错”会进入普通故障初查。若本意是核验研究成果，应说明项目、任务和需要核对的回执。例如“DSH 在研究中同步报错，核对数据并验证远端回执。”版本 `a2e2509` 的分类器将后一句归入不限次范围。两种说法都不会赋予写入或联网权限。

普通问题检查是否减少重复查询。研究接续要核验旧表、新表、依赖、总数和结清状态。若本地已经结清而远端未核验，保留待同步状态，不重复提交研究记录。模型、服务和宿主版本都会影响耗时。

在工作目录选择器打开项目根目录，重新建立会话。只在消息中贴路径不会切换会话的权限范围。对于明确输入和新增数据文件的离线任务，可按[本地另存数据](cli.md#本地另存数据)把五个记忆操作合成两次调用。先复算、检查空值，最后独占新建文件。让宿主独立审查命令。不要为减少提示而关闭审批或允许任意脚本。实际提示次数由客户端、模式和任务决定。

建议从[首页教程](../README.md#六安装与日常使用)开始。新项目执行 `init --library --assistants`。项目内两项技能通过 AGENTS.md 引用，均位于 `.research-memory/tool/skills/`。已初始化的项目先按[升级步骤](release.md)检查版本。项目工具固定为接入时的版本，外部重新安装不会替换项目工具。

- `created` 表示已创建项目指令，`unchanged` 表示已有指令内容一致。重新打开项目，确认助手能读取根目录的 `AGENTS.md`，允许本地命令和项目内写入。
- `merge-required` 表示保留了现有指令。打开 `.research-memory/tool/adapters/project.md`，审核后将适用内容手动合并到原指令。工具只比较完整文件，手动合并后再次运行仍可能提示合并。请检查实际任务回执。
- 遇到工具文件差异会停止。先核对来源和版本，保留本地修改。恢复备份时需要另行恢复普通工作文件，再从相应的软件发行包运行 `setup`。
- 本地库和工具默认由项目内部的 Git 忽略规则保护，`AGENTS.md` 在项目根目录。其他电脑只拿到这个文件时仍需分别准备本地库和工具。

## 从其他目录接续

新项目用 `init --library --assistants --name 年度研究`。省略名称时使用文件夹名，附加 `--no-index` 可跳过登记。首次登记会安装本机查询工具，保留已有工具，请先核实其来源与兼容性。旧项目可用新版工具从项目根目录手动登记。以下命令使用 PowerShell。

```powershell
node .research-memory/tool/bin/research-memory.js register StudyA 年度研究
$locator = "$HOME/.research-memory-index/projects.mjs"
node $locator locate StudyA
```

其他项目只需分别执行登记命令。索引位于个人主目录的 `.research-memory-index`，只登记名称、别名和本地绝对路径。不要上传或共享索引。移动项目后，按登记回执找到对应 JSON，核实并修正 root，再重新查询。

将下面的规则加入各助手的全局指令，打开新会话验证。助手需要有读取索引、加载指令和执行 Node.js 的能力。

> 听到“接着做”“沿用上次”等请求时，提取项目名，执行 `node "$HOME/.research-memory-index/projects.mjs" locate "项目名称"`。仅在 found 且目标相符时使用 matches[0].root，核实工具来源并读取该项目的 AGENTS.md 和技能，无需再询问目录。重名、失效或未找到时先澄清，勿搜索全盘。只读任务不登记。可写任务在项目根目录按项目指令执行 begin，附加 `--root "定位得到的绝对路径"`。若权限不足，尽量一次申请本次任务所需的项目目录权限。保留敏感操作审批。

桌面复测时从无关目录新建会话，只给项目名和研究问题。核对查询、历史读取、新成果的依据、两个文件夹的实际变化。分开统计审批请求与对话澄清。命令测试无法预言客户端会弹出多少次确认。

## 手动接入与手动记录

如果助手无法加载 `AGENTS.md`，将[项目指令](../adapters/project.md)放入该助手的项目设置，重新打开会话。自行管理 CLI 的用户也可以仅使用 `init`，复制发行包内的 `skills/research-memory` 到项目的 `skills/` 下，再使用 [Codex 片段](../adapters/codex.md)或 [DSH 片段](../adapters/dsh.md)。此时需保证对应助手能在项目根目录运行 `research-memory`，或把片段中的命令换成已核对的绝对路径。

自己操作时，在项目根目录执行以下 PowerShell 命令。保留首页的 `$tool` 变量。仅在文件名空闲时复制模板，根据真实操作修改文件，核对 `previous`、来源和引用，再执行第二组命令。

```powershell
$cli = "$tool/bin/research-memory.js"
$task = node $cli begin Researcher 分类研究 | ConvertFrom-Json
Copy-Item "$tool/templates/record.json" ./record.json -Confirm
```

```powershell
node $cli finish $task.task Researcher record.json --offline
node $cli project 分类研究
node $cli check
```

没有可复用变化时，改用 `node $cli finish $task.task Researcher unchanged --offline`。不要把模板原文当作研究结果提交。

## 如何判断维护确实发生

1. 在独立教学目录向助手提出正常的可写任务，例如“按签约年汇总合同数，写出统计规则”，无需提及记忆。
2. 用 `audit` 查看真实助手名、登记与完成数量。用 `status` 和 `project 主题名` 核对任务与事项，再用 `detail 编号` 检查来源。
3. 换一个助手接续任务，检查它是否识别当前版本。并发基准过期时，必须先复核另一端的变更。
4. 仅在另行授权远端写入后，检查 `status` 的 GitHub 回读提交。模型报错、沙箱阻止写入、未加载规则或未调用命令时，不能宣称已自动维护。

`signal 助手 主题` 可以由已有的成果写入钩子调用。它只登记助手、主题、时间和关联任务号。没有独立信号时，工具无法发现从未登记的操作。多条同名任务重叠时，信号关联最近开启的一条，只供排查。工具不扫描聊天记录，不在后台启动模型。

## DSH 未生成回执时

在独立教学项目中检查 `dsh headless --help`，确认当前版本支持 `workspace-write` 和无人值守的审批策略。清楚模型计费方式后，可在研究目录运行以下命令。

```powershell
dsh headless --permission-mode workspace-write --approval-policy never "根据 teaching.json 按地区计算 2021 年签约且入选的合同数，按地区和合同号去重，区分零和缺失，写入 result.json。"
node .research-memory/tool/bin/research-memory.js audit
node .research-memory/tool/bin/research-memory.js status
```

| 观察到的情况 | 核对方法 |
|---|---|
| 模型请求返回 401 或 403 | 在 DSH 中核对当前入口的登录与访问权限。桌面端和 headless 可能使用不同配置 |
| `UNKNOWN_MODEL` | 核对当前入口实际加载的插件和账号可用的模型目录。插件代码里出现的模型名不一定可用 |
| `TRANSPORT` 或 `fetch failed` | 核对当前进程的网络和代理。能连接 GitHub 无法证明模型请求也能成功 |
| 有表格，缺少任务回执 | 检查项目指令是否实际加载及执行本地命令的权限。已有未结任务时先核对任务号 |

不要将密钥、完整配置或请求日志粘贴进项目。只有助手自行完成登记、写入、回读，且交付文件与记录一致，才能认定自主维护通过。

## 定期巡检

需要定期巡检时，可自行设置每日一次的系统计划任务。集中安装用 `research-memory hub daily`，项目内安装用 `research-memory daily`。使用安装时的账号，工作目录选可读写的研究项目目录。只做本地巡检时在命令末尾加 `--offline`。工具不会自行创建计划任务或发送消息。

### Windows 无窗口运行

集中版可用以下命令预览。$tool 必须是已安装副本，$pythonw 必须是本人核实过的 Python 3.8+ 无窗口解释器绝对路径。

```powershell
node $tool hub schedule daily $pythonw
node $tool hub schedule sync-due $pythonw
```

选择一项，在原命令末尾添加 `--apply` 才会注册并回读。daily 每天中午离线巡检，sync-due 仅供已绑定、已批准自动同步的私库，每 15 分钟检查一次到期状态。仅限登录期间以普通权限运行，不替换已有同名任务。升级后旧入口会停止执行，请核对计划任务中的程序、参数、账户和名称，导出旧任务后自行停用并替换。请勿上传含路径的预览结果。

**Windows.** Preview with the installed CLI and a trusted absolute pythonw.exe path. Append `--apply` only for an authorized task. Daily runs offline at noon. The optional private queue check runs every 15 minutes while signed in. Verify the action and exit code. Review and replace old actions after upgrades. No tasks are created during installation.

在登录桌面直接启动 Node 可能弹出终端。计划任务的「隐藏」选项不能防止弹窗。已安装 Python 3.8 或更高版本的用户可以按下表配置，Python 仅用于无窗口启动。修改已有任务前先导出 XML，保留原触发器、账户和工作目录。

| 任务计划程序中的字段 | 填写内容 |
| --- | --- |
| 程序或脚本 | 本机可信的 `pythonw.exe` 绝对路径 |
| 添加参数 | 复制下方整行，将两个示例路径换成实际绝对路径。项目内安装删去 `hub` |
| 起始于 | 研究项目的绝对路径，不加引号 |

```text
-I -B -c "import subprocess,sys;sys.exit(subprocess.call(sys.argv[1:],creationflags=subprocess.CREATE_NO_WINDOW,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL))" "<node.exe 的绝对路径>" "<bin 下 research-memory.js 的绝对路径>" hub daily --offline
```

先手动运行一次任务，确认没有弹窗、上次运行结果为 0，并核对集中共享记忆文件夹内的 `health.json` 更新时间。项目内安装查看 `.research-memory/health.json`。启动器保留原命令的退出码，2 表示巡检有提醒，其他非零结果也应排查。仅在已授权自动同步且希望巡检时联网的情况下移除 `--offline`。
