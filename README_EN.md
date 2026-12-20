# i remember me

**A month later, I still remember what I'm an expert in.**

I also remember why three rows were dropped, which date I used, and which table in my paper needs updating if the rule changes.

**My research stays on my computer.**

Look up research records offline. Keep raw data on your device. If you want to check progress elsewhere, you can sync reviewed, de-identified summaries to a private GitHub repository you control.

**Switch AI assistants. Pick up where you left off.**

Use Codex today, DSH tomorrow and a different assistant a month later. An assistant that can access the same local folder, follow the project instructions and run the CLI can reuse your rules and see where you stopped.

**One skill, one local folder and an optional private GitHub repository.** The `research-memory` skill guides the handoff. The project's `.research-memory/` folder holds the full history. The private repository receives only approved summaries. You still need the local project to resume the full study.

[MIT License](LICENSE) · [Two assistants at work](#when-codex-and-dsh-work-on-the-same-study) · [Privacy and data security](#privacy-and-data-security)

## Privacy and data security

The CLI works without a remote repository. Its sync feature does not upload your raw files, manuscripts or full database. Keeping those files local limits exposure, but it cannot guarantee confidentiality. Cloud models may receive prompt content, plugins may read files, and repository access can change. Compute locally, share only necessary aggregates and review access before syncing.

**Privacy settings travel with the record.** Set `"localOnly": true` when recording work on sensitive data. Later revisions inherit this restriction across assistants. Create a separate reviewed aggregate for sharing. See [security limits](SECURITY.md).

[Skills, plugins and authors](#who-built-the-workflow) · [DSH Less Thinking integration](#a-short-diagnostic-and-a-full-handoff)

[中文首页与架构图](README.md#核心架构) · [Try it](#try-it) · [Design references and credits](#design-references-and-credits) · [Research skills and plugins](#research-skills-and-plugins) · [Maintainer workflow](#maintainer-workflow) · [CLI](docs/cli.md) · [Security](SECURITY.md) · [MIT License](LICENSE)

Last month Codex counted contracts by signing year. A month later, open the same project and ask DSH, “Keep the same rules, count by posting year and keep the original table.”

Research Memory records the rules, file references and links between results in one local project. Assistants that follow the project instructions can check which tables still cite an earlier result. You can also freeze a submission with its registered evidence. The CLI runs offline with Node.js 24.14+ and has no third-party runtime dependencies.

## Who built the workflow

**Research Memory keeps the research trail. [DSH Less Thinking](https://github.com/meigume/dsh-lessthinking) helps DSH decide how far to investigate.** The second project is an optional companion from the same maintainer.

| Source | Skills and plugins used in the workflow |
|---|---|
| Included | [research-memory](skills/research-memory/SKILL.md) |
| Included with supported DSH builds | [office / office-xlsx · deepseek-ai](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-office/README.md) |
| Third-party skills | [stata · dylantmoore](https://github.com/dylantmoore/stata-skill/tree/main/plugins/stata/skills/stata) · [minimax-xlsx · MiniMax-AI](https://github.com/MiniMax-AI/skills/tree/main/skills/minimax-xlsx) |
| Third-party search | [Free Search · DDDMUC](https://github.com/DDDMUC/dsh-free-search) · [ModSearch · liustack](https://github.com/liustack/modsearch/blob/main/docs/dsh.md) |
| Third-party recall, reminders and delivery | [Mneme · slow-stack](https://github.com/slow-stack/mneme) · [Todo Reminder · Meltllsy](https://github.com/Meltllsy/dsh-todo-reminder) · [QQ Bot · tencent-connect](https://github.com/tencent-connect/dsh-qqbot) |

See [installation and examples](#research-skills-and-plugins) and [design credits](#design-references-and-credits). [OpenViking · volcengine](https://github.com/volcengine/OpenViking) informs progressive reading. No external plugin code is bundled.

### A short diagnostic and a full handoff

The [project instructions](adapters/project.md) installed by `init --assistants` separate ordinary troubleshooting from research. Try the [companion rules](https://github.com/meigume/dsh-lessthinking) (`prompts/RULES.md`) before installing the [optional limiter](https://github.com/meigume/dsh-lessthinking) (`plugin/README.md`).

* **Quick diagnostic** — “QQ 机器人偶尔不回消息，可能是什么原因？” Ask for the key missing detail. Start with one to three checks and stop if they reveal nothing new. Do not create a research record.
* **Research handoff** — “继续合同研究，沿用签约年去重规则，按公告年另存统计，保留原表并复核合计。” Verify upstream definitions, preserve the first table, recompute totals, save and read back the record. Report any pending sync separately.

The tested [classifier](https://github.com/meigume/dsh-lessthinking) (`plugin/tool-limit.mjs` · `a2e2509`) flagged the first Chinese prompt as a fault and exempted the second. The optional plugin blocks calls after five for qualifying short requests. This test does not measure latency or validate other languages. Report interruptions without bypassing approvals.

**Batch related edits.** After opting into automatic sync, use `--defer-sync` to queue reviewed summaries for 30 minutes from the first edit. Run `sync-due` to check the queue. No scheduler is installed. Manual or daily sync can send the batch earlier.

## When Codex and DSH work on the same study

DSH was comparing two periods when Codex finished checking missing observations. **Before saving, DSH noticed the update, read the findings from Codex and then submitted its analysis.** The researcher never had to relay the findings between chats.

| Time | What happened |
|---|---|
| 14:44 | DSH read the existing rules and began its comparison. |
| 14:52 | Codex saved the results of its missing data checks. |
| Shortly after | DSH detected an update in the shared records. |
| Before saving | DSH refreshed and read the new findings. |
| 15:00 | DSH saved its analysis. |
| 15:01 | With approval, DSH synced and verified the private repository. |
| 15:08 | Codex saved another update. All three results remained available separately. |

This anonymized case comes from a real study using the personal edition. In the open-source CLI, `begin` captures the topic's current version. If another assistant updates that topic, `finish` stops the save. The assistant can use `refresh` to review changes and decide whether to repeat any calculations. This check protects research records. Assistants should still use separate working files.

[Review the task and refresh commands](docs/cli.md#任务和检索) · [Set up a shared project](docs/assistants.md)

Use `handoff TOPIC` to read the latest work, evidence, review flags and open tasks. A writable task receives this briefing at `begin`. Before accessing files, assistants can [register planned reads and writes](docs/cli.md#文件读写与版本比较) with `reserve`. Multiple readers can share a file. Conflicting writes stop at registration. External programs can still edit files.

Use `diff NEW_ID` to compare the rules, files and downstream dependencies with the previous record. When both records include a count with the same unit and scope, the report shows the net change. Compare individual keys to establish which observations entered or left.

## How it works

```mermaid
flowchart TD
    A["Codex, DSH or another compatible assistant"] --> S["research-memory skill"]
    S --> T["Project CLI"]
    T --> L["Local folder · rules, history, evidence and dependencies"]
    L --> P["Separately written and reviewed summaries"]
    P -.-> G["Optional private GitHub repository"]
```

One way to organize a research collection is to keep six sections for close reading, literature threads, a knowledge graph, research ideas, active studies and data resources. This is a suggested structure for your own notes. The CLI does not automatically build a literature graph.

## Design references and credits

**One more contract came in. Which table needs a second look?** Suppose you add a qualifying contract to [the teaching example](examples/teaching.json) for 乙区, signed in 2021 and posted in 2022. The 2021 signing count rises from 0 to 1. The posting count stays at 0. After revising only the signing table, run `impact` on its previous record to find the comparison workbook that still cites it.

| Reference | Useful idea | How it applies to this study |
|---|---|---|
| [OpenViking](https://github.com/volcengine/OpenViking) · [Context model](https://docs.openviking.ai/en/concepts/context-model) | Start with a summary and open the source when needed. | `handoff` surfaces up to four relevant results. Pick the signing table, inspect its deduplication rule with `detail`, then check the original contracts. |
| [Mneme](https://github.com/slow-stack/mneme) | Recover leads from earlier conversations. | If you recall that 乙区 had zero contracts, check the original file and edition. Records that failed selection and a complete absence of records have different meanings. |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) and [its plugins](#dsh-plugins) | Choose tools for the task at hand. | Add search, reminders or file delivery as needed. The bundled CLI handles the review above on its own. |

Thanks to the maintainers of these projects. OpenViking is a design reference. Research Memory stores versions and links in SQLite and renders readable Markdown. The plugins we have used are optional. No separate database service is required.

**What gets simpler?** For offline tasks with known inputs and new data outputs, [two calls](docs/cli.md#本地另存数据) cover five bookkeeping steps.

1. `start-local` checks write access, opens the task with a briefing and registers the files.
2. After you compute, save and verify the new data, `finish-local` records the output signal and saves the revision with its downstream impact.

These counts cover bookkeeping calls. Computation, file verification and host approvals still apply.

## Maintainer workflow

How does a change from a private study reach other researchers? For example, a lookup can now accept `v1` from an old notebook. The lookup logic travels with the release. The notebook and project paths stay on the original computer.

The maintainer runs the following workflow locally. The open-source package provides [research record and version management](docs/cli.md). It does not install the maintainer’s scheduled tasks, private settings or publishing permissions.

| Feature | Who does what |
|---|---|
| 1. Change detection | At task completion, a script compares fingerprints of tool code and assistant instructions. |
| 2. Assistant handoff | Codex and DSH share task progress. If one assistant is editing a candidate, the other waits. |
| 3. Review for reuse | The assistant identifies reusable features and records why personal settings were excluded. |
| 4. Privacy review and porting | The assistant reimplements reusable logic in an isolated source copy and uses teaching data for tests. |
| 5. Documentation | The assistant updates both READMEs, release notes and usage examples. |
| 6. Tests and packaging | Scripts check for sensitive content and unexpected files, test the extracted source, install offline and run the demo. |
| 7. Release candidate | Once checks pass, one candidate ID ties together the source archive, installer and checksums. |
| 8. Approval request | The assistant reports changes, exclusions and test results. Public pushes require approval for that candidate. |
| 9. Batching and deduplication | Deferred changes can carry forward. Each candidate triggers one reminder. |
| 10. Daily follow-up | A local scheduled task checks for missed changes so Codex can resume unfinished work. |

**Verification** Local checks covered candidate creation, blocking failed builds, offline installation and duplicate reminders. The daily trigger and a full independent DSH port still need live verification. A human reviews the changes alongside the automated privacy scans.

## Looking up older records

You can look up a reference from an old notebook using `detail v1` or `detail ID-000001`. Both identify record 1. To find the first edition of a particular item, use `edition TOPIC ITEM 1`.

## Try it

From the extracted source directory, run the following commands.

```sh
node bin/research-memory.js --help
node examples/demo.js
node --test
```

The demo creates a separate folder. It computes three examples from hand-authored teaching data. You can inspect the local Markdown index under `.research-memory/views/`. No model or remote account is required.

## Start a study

Choose one starting point in Windows PowerShell. From the extracted source root, run `$tool = (Resolve-Path .).ProviderPath` and `Set-Location ..`. Alternatively, start next to the verified local package and run these two commands.

```powershell
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.1.0-rc.6.tgz
$tool = (Resolve-Path ./memory-tools/node_modules/research-memory-cli).ProviderPath
```

Use a new folder. The following steps install the local CLI, instructions and skill without changing global configuration.

```powershell
New-Item -ItemType Directory -Path my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node "$tool/bin/research-memory.js" init --assistants
    if ($LASTEXITCODE -eq 0) {
        Copy-Item "$tool/examples/teaching.json" .
        node .research-memory/tool/bin/research-memory.js status
    }
}
```

Open my-study as a new project in a coding assistant that reads AGENTS.md and can run commands. Ask it to save a count of selected contracts signed in 2021 by area from teaching.json, deduplicating by area and contract ID and distinguishing zero from missing. Expect 甲区 1, 乙区 0, 丙区 missing. Run the checks below from my-study. Look for one completed task, no open tasks, a saved record with evidence and zero alerts.

```powershell
node .research-memory/tool/bin/research-memory.js audit
node .research-memory/tool/bin/research-memory.js status
node .research-memory/tool/bin/research-memory.js detail 1
node .research-memory/tool/bin/research-memory.js check
```

For a real project, omit the teaching file. Run `setup` instead of `init --assistants` if you already initialized a database with this CLI. If you see `merge-required`, review and merge the [instructions](adapters/project.md) into your existing project rules before reopening the project.

## Research skills and plugins

For a local task with known inputs and new data outputs, [start-local and finish-local](docs/cli.md#本地另存数据) combine five bookkeeping steps into two calls. Open the actual project folder first. Both commands retain host review. The number of approval prompts depends on the client and the requested work.

We usually use Codex to write and check code and DSH to resume the work and review tables. Both follow the project instructions and use the [research-memory skill](skills/research-memory/SKILL.md) installed by `init --assistants`. The other tools below are optional and distributed separately.

**First, test the handoff without extensions.** After the first task above, open the same `my-study` folder in a fresh DSH session. Confirm it reads `AGENTS.md` and ask the following.

> How did we count contracts last time? Keep the area list, selection, deduplication and missing-value rules. Count by posting year for 2021. Save a separate result, preserve the original and explain the change for 甲区.

| [Teaching input](examples/teaching.json) | Signed in 2021 | Posted in 2021 | Check |
|---|---:|---:|---|
| 甲区 | 1 | Missing | The duplicate rows represent one contract A, posted in 2022. |
| 乙区 | 0 | 0 | Contract B exists but was not selected. |
| 丙区 | Missing | Missing | Listed area with no contracts. |

Run `detail 2`, `audit`, `status` and `check` with the same CLI prefix as above. Expect separate definitions, an unchanged first table, no open tasks and zero alerts. The seven-day audit groups completions by assistant. When you run both steps today, look for one completion per assistant or two for a single assistant.

### Skills for analysis and reporting

| Skill | Installation | What to check and record |
|---|---|---|
| [stata](https://github.com/dylantmoore/stata-skill/tree/main/plugins/stata/skills/stata) | Copy the entire upstream `plugins/stata/skills/stata` folder. Execution requires a separate Stata installation. | Ask Codex to write or review a do-file. Record keys, before and after counts and the log when run. Label code-only reviews explicitly. |
| [office](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-office/README.md) | Use a DSH Desktop build with Office support. Check for `office` and `office-xlsx` in the skill list. | Use `office-xlsx` to make a comparison workbook. Explain blanks, register the output and link both source records. |
| [minimax-xlsx](https://github.com/MiniMax-AI/skills/tree/main/skills/minimax-xlsx) | Copy the full `skills/minimax-xlsx` folder and follow its instructions for any script dependencies. | Reopen the workbook and compare cells against the expected counts above. Note discrepancies and any unverified formulas. |

For external skills, download and review the upstream source, record its revision and copy the specified folder into the project's `.agents/skills/` directory. Keep supporting files alongside the skill, e.g. `.agents/skills/stata/SKILL.md`. Reopen the project and ask the assistant to identify the skill and describe its purpose without editing files. See [Codex discovery](https://developers.openai.com/codex/skills/) and [DSH discovery](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/skills.md).

### DSH plugins

These are plugins we have used. Check permissions and host compatibility first. With the `dsh` CLI installed, run only the command you need. Replace `desktop` with `web` for the web profile. QQ Bot uses a separate `qqbot` profile. Reopen the chosen profile and check for the named tools in a new session.

| Plugin and installation | How it fits the workflow |
|---|---|
| [Free Search](https://github.com/DDDMUC/dsh-free-search) · `dsh plugin --profile desktop add dsh-free-search` | Use `advanced_search` only with approved public queries. Verify the original source and record the URL, date and scope. |
| [ModSearch](https://github.com/liustack/modsearch/blob/main/docs/dsh.md) · `dsh plugin --profile desktop add @liustack/modsearch` | With a public URL, use `read_page` to check sample coverage or an indicator definition. Record the section and URL. Check what the reading service receives first. |
| [Mneme](https://github.com/slow-stack/mneme) · `dsh plugin --profile desktop add @modusensus/dsh-mneme` | Review extraction and external model settings. Treat `memory_search` hits as leads. Check `handoff`, `detail` and the original files. Flag conflicts and preserve the existing rule. |
| [Todo Reminder](https://dshmarket.com/p/Meltllsy/dsh-todo-reminder/) · `dsh plugin --profile desktop add dsh-todo-reminder` | Record “check zeros and blanks” in `next`. For a reminder, use `todo_add` and verify with `todo_list`. Save the actual findings after the review. |
| [Tencent QQ Bot](https://github.com/tencent-connect/dsh-qqbot) · `dsh plugin --profile qqbot add @tencent-connect/dsh-qqbot` | Follow the upstream bot setup. Check the edition, file and recipient. Use `qqbot_send_file` for an anonymized deliverable only with explicit authorization. |

Choose the search plugin you need. If you install both, check which search provider is active. Web searches and file delivery need separate configuration and permission. Saving a local record triggers neither action.

**Try a third task** with a spreadsheet skill enabled.

> Create comparison.xlsx from the two saved tables. Preserve both originals. Use one row per area and one count per definition. Keep numeric zeros, leave missing counts blank and explain why. Reopen and check each cell. Identify both source records.

After `begin`, the assistant should `reserve` the inputs and output, link both verified records in `depends` and list the workbook in `files`. Plugins do not run `finish` or copy their notes into the project automatically.

```powershell
node .research-memory/tool/bin/research-memory.js detail 3
node .research-memory/tool/bin/research-memory.js impact 1
node .research-memory/tool/bin/research-memory.js impact 2
node .research-memory/tool/bin/research-memory.js check
```

Record 3 should list the workbook. Both `downstream` lists should include record 3, with zero alerts from `check`. These IDs assume a fresh teaching project with exactly these three records.

## Versions and sharing

Each item in a topic starts at edition 1. Use `edition TOPIC ITEM NUMBER` to retrieve earlier work. Keep the numeric record IDs in `previous` and `depends` for provenance. Run `impact ID` to inspect references and downstream results. Assign immutable labels with `tag`. Use `freeze` to preserve the registered files and records together. Backups include frozen evidence but exclude ordinary working files. Protect the database and backup directory like the original research data.

You can register a project locally with `register StudyA` and look it up from another folder with `locate StudyA`. Run `preflight` in its root before writing. For an existing rc.2 installation, [review the upgrade steps](docs/release.md#升级已有项目) before replacing a project tool. Each private repository can host separate project folders. Review the progress page, rules and individual records with `preview` before syncing.

The optional [assistant skill](skills/research-memory/SKILL.md) relies on actual CLI calls. Audit signals cover only instrumented writes. GitHub support is experimental, disabled by default and restricted to initialized private repositories. Review every shared field before enabling sync. This release candidate ships Chinese CLI messages and documentation. See [release notes](docs/release.md) for test coverage and limitations.

[MIT](LICENSE)
