# 让助手使用同一份研究库

建议从[首页教程](../README.md#第一次让-ai-维护研究记录)开始。新项目执行 `init --assistants`。已初始化的本工具项目使用外部发行包中的命令 `node "$tool/bin/research-memory.js" setup`。在项目目录中运行，`$tool` 指向发行包根目录。项目工具会固定为接入时的版本，外部重新安装不会替换项目工具。

- `created` 表示已创建项目指令，`unchanged` 表示已有指令内容一致。重新打开项目，确认助手能读取根目录的 `AGENTS.md`，允许本地命令和项目内写入。
- `merge-required` 表示保留了现有指令。打开 `.research-memory/tool/adapters/project.md`，审核后将适用内容手动合并到原指令。工具只比较完整文件，手动合并后再次运行仍可能提示合并。请检查实际任务回执。
- 遇到工具文件差异会停止。先核对来源和版本，保留本地修改。恢复备份时需要另行恢复普通工作文件，再从相应的软件发行包运行 `setup`。
- 本地库和工具默认由项目内部的 Git 忽略规则保护，`AGENTS.md` 在项目根目录。其他电脑只拿到这个文件时仍需分别准备本地库和工具。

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

## 定期巡检

在系统计划任务中设置每日运行 `research-memory daily`，工作目录选择研究项目。运行账号需要读写项目的权限。如果使用源码，选择 Node 为程序，参数为 CLI 绝对路径和 `daily`。在计划任务中使用绝对路径。结果写入 `.research-memory/health.json`，异常退出码为 2。可由本地调度器根据非零退出码通知。不会自行创建计划任务或发送消息。
