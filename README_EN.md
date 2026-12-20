# Research Memory

[中文首页与架构图](README.md#核心架构) · [MIT License](LICENSE) · [Research skills and plugins](#research-skills-and-plugins) · [Maintainer workflow](#maintainer-workflow) · [CLI](docs/cli.md) · [Security](SECURITY.md)

A project-local CLI for research handoffs. It tracks revisions, checks files, follows declared dependencies, and preserves a submission together with its registered evidence. It works offline with Node.js 24.14+ and has no third-party runtime dependencies.

## When Codex and DSH work on the same study

DSH was comparing two periods when Codex finished checking missing observations. **Before saving, DSH noticed the update, read the findings from Codex and then submitted its analysis.** The researcher never had to relay the findings between chats.

| Time since DSH started | What happened |
|---|---|
| Start | DSH read the existing rules and began its comparison while Codex investigated missing observations. |
| About 8 minutes | Codex saved its findings. |
| Before DSH submitted | DSH checked the task status, found its starting version was out of date and reviewed the new record. |
| About 16 minutes | The researcher approved the sync. DSH saved its analysis and verified the progress, rules and detailed entry in a private GitHub repository. |
| About 24 minutes | Codex saved a follow-up data update. All three results remained available separately. |

This anonymized case comes from a real study using the personal edition. In the open-source CLI, `begin` captures the topic's current version. If another assistant updates that topic, `finish` stops the save. The assistant can use `refresh` to review changes and decide whether to repeat any calculations. This check protects research records. Assistants should still use separate working files.

[Review the task and refresh commands](docs/cli.md#任务和检索) · [Set up a shared project](docs/assistants.md)

Use `handoff TOPIC` to read the latest work, evidence, review flags and open tasks. A writable task receives this briefing at `begin`. Before accessing files, assistants can [register planned reads and writes](docs/cli.md#文件读写与版本比较) with `reserve`. Multiple readers can share a file. Conflicting writes stop at registration. External programs can still edit files.

Use `diff NEW_ID` to compare the rules, files and downstream dependencies with the previous record. When both records include a count with the same unit and scope, the report shows the net change. Compare individual keys to establish which observations entered or left.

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
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.1.0-rc.4.tgz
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

Review permissions and host compatibility first. With the `dsh` CLI installed, run only the command you need. Replace `desktop` with `web` for the web profile. Reopen that profile and check for the named tools in a new session.

| Plugin and installation | How it fits the workflow |
|---|---|
| [Free Search](https://github.com/DDDMUC/dsh-free-search) · `dsh plugin --profile desktop add dsh-free-search` | Use `advanced_search` only with approved public queries. Verify the original source and record the URL, date and scope. |
| [Mneme](https://github.com/slow-stack/mneme) · `dsh plugin --profile desktop add @modusensus/dsh-mneme` | Review extraction and external model settings. Treat `memory_search` hits as leads. Check `handoff`, `detail` and the original files. Flag conflicts and preserve the existing rule. |
| [Todo Reminder](https://dshmarket.com/p/Meltllsy/dsh-todo-reminder/) · `dsh plugin --profile desktop add dsh-todo-reminder` | Record “check zeros and blanks” in `next`. For a reminder, use `todo_add` and verify with `todo_list`. Save the actual findings after the review. |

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
