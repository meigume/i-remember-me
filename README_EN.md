# i remember me

**A month later, I still remember what I'm an expert in.**

I also remember why three rows were dropped, which date I used, and which table in my paper needs updating if the rule changes.

**One skill, one local folder and an optional private GitHub repository.**

**Trace a result back to the paper that inspired it.** [Explore the research library](#research-library) to follow a question from reading notes to a dataset and an analysis.

Use Codex today, DSH tomorrow and a different assistant a month later. Records stay local by default. Your raw data can stay on your computer.

**[Download ZIP](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/research-memory-0.2.0-source.zip) · [Ask AI to install](#ask-ai-to-install) · [Manual setup](#verify-the-download)**

[Project](https://github.com/meigume/i-remember-me) · [0.2.0 release](https://github.com/meigume/i-remember-me/releases/tag/v0.2.0) · [Local TGZ](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/research-memory-cli-0.2.0.tgz) · [Checksums](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/SHA256SUMS-0.2.0.txt) · [Upgrade](docs/release.md#升级已有项目) · [中文首页](README.md) · [MIT License](LICENSE)

**A handoff in 30 seconds**

Today you ask Codex to count contracts by signing year and remove duplicates. A month later you ask DSH to use publication year and keep the original. The 2021 count for 甲区 changes from **1 to missing** because the contract was published in 2022. 乙区 stays at **zero** because records exist but none qualify.

A compatible assistant reads the project instructions, checks the previous rules and calls the local CLI to save progress after each task. There is no background watcher. Verify completed tasks with `audit`.

**One-minute tour** · Captured from the local report using fictional data. The script runs the CLI under two assistant labels without calling AI models.

![Progress, rules, handoff and impact review](docs/demo/tour.gif)

[Progress](docs/demo/progress.png) · [Rules](docs/demo/rules.png) · [Handoff](docs/demo/handoff.png) · [Impact](docs/demo/impact.png)

## Contents

**Part I · Research memory**

- Chapter 1 · [How it works](#how-it-works)　The skill, folder and optional repository
- Chapter 2 · [Available features](#available-features)　Questions the tool can answer
- Chapter 3 · [Privacy and data security](#privacy-and-data-security)　What stays local

**Part II · Your first study**

- Chapter 4 · [Try it](#try-it)　Run the teaching examples
- Chapter 5 · [Start a study](#start-a-study)　Install, initialize and verify a handoff

**Part III · Everyday collaboration**

- Chapter 6 · [When Codex and DSH work on the same study](#when-codex-and-dsh-work-on-the-same-study)　A real handoff
- Chapter 7 · [Versions and sharing](#versions-and-sharing)　Revisions, snapshots and sync
- Chapter 8 · [Research skills and plugins](#research-skills-and-plugins)　Mneme and DSH Less Thinking

**Part IV · Design and verification**

- Chapter 9 · [Design references and credits](#design-references-and-credits)　Comparison with OpenViking
- Chapter 10 · [Verification and future work](#verification-and-future-work)　Tests and plans

**Appendix**　[Maintainer workflow](#maintainer-workflow) · [CLI](docs/cli.md) · [License](#license)

## Part I · Research memory

### How it works

```mermaid
flowchart TD
    A["Research request"] --> B["Assistant with research-memory"]
    B <--> C["Local project"]
    C -.->|"Reviewed summaries only"| D["Optional private GitHub repository"]
```

<details>
<summary>How the CLI handles the handoff</summary>

```mermaid
flowchart TD
    A["Codex, DSH or another compatible assistant"] --> S["research-memory skill"]
    S --> T["Project CLI"]
    T --> L["Local folder · rules, history, evidence and dependencies"]
    L --> P["Separately written and reviewed summaries"]
    P -.-> G["Optional private GitHub repository"]
```

</details>

| Goal | What to set up |
|---|---|
| Resume your work | Node.js and the local CLI with its bundled skill |
| Change assistants | Both read instructions and run commands in the same folder |
| Review summaries elsewhere | Optional private repository. Keep the local project for a full handoff. Plugins are optional. |

#### Research library

[Blank library](templates/library/README.md) · [Fictional study](examples/library/README.md) · [Recording rules](docs/cli.md#科研知识库)

A study links two reading notes, a literature comparison, a graph, a hypothesis, a dataset and the project result. Only verified pairs appear as edges. A change in upstream evidence flags dependent work for review.

![From two readings to a research project](docs/demo/library.gif)

[Home](docs/demo/library-home.png) · [Reading](docs/demo/library-reading.png) · [Ideas](docs/demo/library-ideas.png) · [Projects](docs/demo/library-projects.png)

The recording shows generated Markdown with custom styling and CLI labels. From the source root run `node examples/library/demo.js` and open `home` in a Markdown reader. Expect two readings, one connection and group means of 5 and 2. Follow the links below the graph if your viewer disables node clicks. The fictional example cannot establish causality.

The tutorial creates an empty library. For basic mode use `init --assistants`. Optional private sync shares separately approved summaries only.

The `research-memory` skill guides the handoff. The project's `.research-memory/` folder holds the full history. The private repository receives only approved summaries. You still need the local project to resume the full study.

Research Memory records the rules, file references and links between results in one local project. Assistants that follow the project instructions can check which tables still cite an earlier result. You can also freeze a submission with its registered evidence. The CLI runs offline with Node.js 24.14+ and has no third-party runtime dependencies.

### Available features

| Research question | How to check |
|---|---|
| Where did I stop? | Use `handoff` to find relevant results and `detail` to review the evidence. |
| Who else is editing this? | Register file access with `reserve` and review changes with `refresh`. |
| What needs recalculating? | Use `diff` to compare revisions and `impact` to trace dependent work. |
| Which edition did I submit? | Use `history` and `freeze` to preserve a chosen result and its registered sources. |
| What can I recover? | `backup` saves the database and frozen files. Back up other project files separately. |
| What can I share? | Mark sensitive work `localOnly` and use `preview` to inspect separately written summaries. |

Encrypted backups on another disk, plugin audits and scheduled tasks in our personal setup require separate configuration.

### Privacy and data security

**My research stays on my computer.**

Look up research records offline. Keep raw data on your device. If you want to check progress elsewhere, you can sync reviewed, de-identified summaries to a private GitHub repository you control.

The CLI works without a remote repository. Its sync feature does not upload your raw files, manuscripts or full database. Keeping those files local limits exposure, but it cannot guarantee confidentiality. Cloud models may receive prompt content, plugins may read files, and repository access can change. Compute locally, share only necessary aggregates and review access before syncing.

**Privacy settings travel with the record.** Set `"localOnly": true` when recording work on sensitive data. Later revisions inherit this restriction across assistants. Create a separate reviewed aggregate for sharing. See [security limits](SECURITY.md).

After initialization run this offline check from the study folder.

```powershell
node .research-memory/tool/bin/research-memory.js safety
```

Review current `localOnly` and `shared` counts. Investigate any `tracked` or `unignored` data candidates before committing. Ignoring a tracked file does not untrack it. If Git is unavailable or unconfirmed, the check is incomplete. Only use `safety --github` if GitHub CLI may send repository names to verify visibility. Stop before pushing to public or unverified destinations. This check does not inspect history or guarantee confidentiality.

[↑ Contents](#contents)

## Part II · Your first study

### Try it

**0.2.0 · Preview** · Install [Node.js](https://nodejs.org/en/download) 24.14 or newer. No runtime packages or GitHub account required. Examples use Windows PowerShell.

#### Ask AI to install

Open an empty folder in your assistant, paste this request, then skip to [the first task](#first-task).

```text
Install i remember me from [0.2.0](https://github.com/meigume/i-remember-me/releases/tag/v0.2.0) here.
Check Node.js 24.14 or newer. Use local research-memory-0.2.0-source.zip
and SHA256SUMS-0.2.0.txt or fetch missing files from this release.
Stop if Node is missing or the SHA256 check fails. Extract into a new folder.
Create my-study beside it, run init --library --assistants using the extracted bin/research-memory.js
and copy examples/teaching.json into my-study. Report the version, folder and status.
Do not overwrite files, change global settings or bind a remote.
```

#### Verify the download

Download either ZIP or TGZ and the matching checksum list above into a new folder. Type `powershell` into the folder address bar and press Enter. Compare the hash to the line with the same filename, ignoring case. Stop on missing files, a mismatch or an older Node version.

```powershell
node --version
Get-FileHash -Algorithm SHA256 -Path ./research-memory-*.zip,./research-memory-*.tgz | Format-List
Get-Content -Encoding UTF8 ./SHA256SUMS-0.2.0.txt
```

For TGZ go to [B](#b--local-tgz). For ZIP extract and enter the source folder in the same window.

```powershell
Expand-Archive -LiteralPath ./research-memory-0.2.0-source.zip -DestinationPath ./memory-source
Set-Location ./memory-source
```

Run the offline demo.

```sh
node bin/research-memory.js --help
node examples/demo.js
node bin/research-memory.js --version
```

Open `report` in a browser or open `tour.html` in the new `directory`. Explore the four tabs. Expect `alerts: 0`. The demo computes three examples from fictional data without a model or a remote account. For optional source tests run `node --test`.

### Start a study

Choose A or B after [verification](#verify-the-download).

#### A · Source ZIP

Stay in the extracted source folder.

```powershell
$tool = (Resolve-Path .).ProviderPath
Set-Location ..
```

#### B · Local TGZ

In the download folder with npm installed, run

```powershell
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.2.0.tgz
$tool = (Resolve-Path ./memory-tools/node_modules/research-memory-cli).ProviderPath
```

Use a new folder. The following steps install the local CLI, instructions and skill without changing global configuration.

```powershell
node "$tool/bin/research-memory.js" --version
New-Item -ItemType Directory -Path my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node "$tool/bin/research-memory.js" init --library --assistants
    if ($LASTEXITCODE -eq 0) {
        Copy-Item "$tool/examples/teaching.json" .
        node .research-memory/tool/bin/research-memory.js status
    }
}
```

Expect `0.2.0`, `instructions: created`, `current: 0` and an empty `open`. Open `.research-memory/views/library/README.md` to see six sections. Run `status` to find the library. Merge existing instructions if prompted. Check JSON and exit status after a SQLite ExperimentalWarning.

#### First task

Open my-study in a new Codex or DSH session. Confirm it reads AGENTS.md and can run commands. If necessary add the file contents to project instructions and reopen.

> From teaching.json count selected contracts signed in 2021 by area, deduplicate by area and contract ID, distinguish zero from missing, save a summary and explain the rule.

Expect 甲区 1, 乙区 0, 丙区 missing. Run these checks from my-study. Look for one completed task, no open tasks, a saved record with evidence and zero alerts.

```powershell
node .research-memory/tool/bin/research-memory.js audit
node .research-memory/tool/bin/research-memory.js status
node .research-memory/tool/bin/research-memory.js detail 1
node .research-memory/tool/bin/research-memory.js check
```

For a real project, omit the teaching file. For existing databases, back up and follow the [upgrade instructions](docs/release.md#升级已有项目). If you see `merge-required`, review and merge the [instructions](adapters/project.md) into your project rules before reopening.

#### Verify a handoff

For a local task with known inputs and new data outputs, [start-local and finish-local](docs/cli.md#本地另存数据) combine five bookkeeping steps into two calls. Open the actual project folder first. Both commands retain host review. The number of approval prompts depends on the client and the requested work.

**First, test the handoff without extensions.** After the first task above, open the same `my-study` folder in a fresh DSH session. Confirm it reads `AGENTS.md` and ask the following.

> How did we count contracts last time? Keep the area list, selection, deduplication and missing-value rules. Count by posting year for 2021. Save a separate result, preserve the original and explain the change for 甲区.

| [Teaching input](examples/teaching.json) | Signed in 2021 | Posted in 2021 | Check |
|---|---:|---:|---|
| 甲区 | 1 | Missing | The duplicate rows represent one contract A, posted in 2022. |
| 乙区 | 0 | 0 | Contract B exists but was not selected. |
| 丙区 | Missing | Missing | Listed area with no contracts. |

Run `detail 2`, `audit`, `status` and `check` with the same CLI prefix as above. Expect separate definitions, an unchanged first table, no open tasks and zero alerts. The seven-day audit groups completions by assistant. When you run both steps today, look for one completion per assistant or two for a single assistant.

#### Quick checks and common questions

- [ ] A fresh session can explain the source and deduplication rule.
- [ ] The original and revised tables are separate and match the expected results.
- [ ] No tasks remain open, and `check` reports zero alerts.
- [ ] Handoff works without GitHub. If you opt into sync, inspect `preview` for unintended disclosures.

**Only one assistant?** Use two sessions in the same project. **Moving computers?** Transfer the local project and its sources after stopping writes and testing a backup. A private summary alone cannot restore the database.

**Model costs?** The local demo uses no model. Assistants and plugins may charge separately. **Wrong rule?** Check the evidence, revise the item and review dependent results.

[↑ Contents](#contents)

## Part III · Everyday collaboration

### When Codex and DSH work on the same study

**Switch AI assistants. Pick up where you left off.**

Last month Codex counted contracts by signing year. A month later, open the same project and ask DSH, “Keep the same rules, count by posting year and keep the original table.”

The new assistant needs access to the same local project and must be able to follow its instructions and run the CLI.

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

#### Everyday prompts

- Where did I stop? Show the evidence for each unresolved issue.
- If software counts as a service, which tables need updating? Only list the impact.
- Compare the submitted sample and the current one. Which areas changed and why?

### Versions and sharing

Each item in a topic starts at edition 1. Use `edition TOPIC ITEM NUMBER` to retrieve earlier work. Keep the numeric record IDs in `previous` and `depends` for provenance. Run `impact ID` to inspect references and downstream results. Assign immutable labels with `tag`. Use `freeze` to preserve the registered files and records together. Backups include frozen evidence but exclude ordinary working files. Protect the database and backup directory like the original research data.

You can register a project locally with `register StudyA` and look it up from another folder with `locate StudyA`. Run `preflight` in its root before writing. For an existing rc.2 installation, [review the upgrade steps](docs/release.md#升级已有项目) before replacing a project tool. Each private repository can host separate project folders. Review the progress page, rules and individual records with `preview` before syncing.

The optional [assistant skill](skills/research-memory/SKILL.md) relies on actual CLI calls. Audit signals cover only instrumented writes. GitHub support is experimental, disabled by default and restricted to initialized private repositories. Review every shared field before enabling sync. This release candidate ships Chinese CLI messages and documentation. See [release notes](docs/release.md) for test coverage and limitations.

#### Looking up older records

You can look up a reference from an old notebook using `detail v1` or `detail ID-000001`. Both identify record 1. To find the first edition of a particular item, use `edition TOPIC ITEM 1`.

**Batch related edits.** After opting into automatic sync, use `--defer-sync` to queue reviewed summaries for 30 minutes from the first edit. Run `sync-due` to check the queue. No scheduler is installed. Manual or daily sync can send the batch earlier.

### Research skills and plugins

We developed two skills. **Only [research-memory](skills/research-memory/SKILL.md) ships with this release.** Run `init --library --assistants` and load the [project instructions](docs/assistants.md). This skill guides daily handoffs, revisions and evidence checks. Our separate `project-memory` skill organizes source material, decisions and procedures into a project structure with a short entry card. You can complete the tutorial without it.

#### Recall leads with Mneme

Our main optional DSH plugin is [Mneme by slow-stack](https://github.com/slow-stack/mneme). If it recalls a zero for 乙区, check the saved rule and source in Research Memory before treating that recollection as evidence.

For a DSH web profile, check [upstream compatibility](https://github.com/slow-stack/mneme#安装), run `dsh plugin --profile web add @modusensus/dsh-mneme`, then start `dsh web`. Use the appropriate profile for other setups. Storage is local, but consolidation and summaries may use a configured model. Review the [privacy notes](https://github.com/slow-stack/mneme#隐私承诺) first.

#### A short diagnostic and a full handoff

**If you use DSH, start with our companion project [DSH Less Thinking](https://github.com/meigume/dsh-lessthinking).** Try its daily rules in `prompts/RULES.md` first. Check that short troubleshooting stays focused and research still gets a full review. Consider the optional limiter in `plugin/README.md` only if ordinary checks keep repeating.

* **Quick diagnostic** — “QQ 机器人偶尔不回消息，可能是什么原因？” Ask for the key missing detail. Start with one to three checks and stop if they reveal nothing new. Do not create a research record.
* **Research handoff** — “继续合同研究，沿用签约年去重规则，按公告年另存统计，保留原表并复核合计。” Verify upstream definitions, preserve the first table, recompute totals, save and read back the record. Report any pending sync separately.

The tested [classifier](https://github.com/meigume/dsh-lessthinking) (`plugin/tool-limit.mjs` · `a2e2509`) flagged the first Chinese prompt as a fault and exempted the second. The optional plugin blocks calls after five for qualifying short requests. This test does not measure latency or validate other languages. Report interruptions without bypassing approvals.

[↑ Contents](#contents)

## Part IV · Design and verification

### Design references and credits

We borrowed the idea of [reading in layers](https://docs.openviking.ai/en/concepts/context-model) from [OpenViking by volcengine](https://github.com/volcengine/OpenViking). Start with a brief summary, review the overview and open the source when needed. No OpenViking installation is required.

| Question | OpenViking | i remember me |
|---|---|---|
| What does it organize? | General agent context, including resources, memories and skills | Research decisions, evidence, results and revisions |
| How do I find evidence? | Navigate from directory abstracts and overviews to full content | Start with `handoff`, then use `detail` to find the rule and its source |
| When is it useful? | Building applications that retrieve several types of context | Resuming a local study and checking which results a change affects |

**Our goal is to reduce repeated explanations and keep decisions traceable.** If a newly recorded contract was signed in 2021 but posted in 2022, the 2021 signed count may change while the posted count stays the same. Use `impact` to identify tables that still cite the previous count.

**What gets simpler?** For offline tasks with known inputs and new data outputs, [two calls](docs/cli.md#本地另存数据) cover five bookkeeping steps.

1. `start-local` checks write access, opens the task with a briefing and registers the files.
2. After you compute, save and verify the new data, `finish-local` records the output signal and saves the revision with its downstream impact.

These counts cover bookkeeping calls. Computation, file verification and host approvals still apply.

### Verification and future work

The local 0.2.0 checks cover Windows ZIP setup, offline TGZ installation and a teaching handoff. The recording uses CLI labels without running a DSH model.

Release 0.1.0-rc.6 passed 18 automated tests and CI on Windows, macOS and Linux. The downloaded package installed offline. Both demos ran without alerts. The personal workflow example above is one observed handoff. Test your own model, permissions and plugins separately.

Possible next steps include more assistant setup examples, a dependency graph and simpler recovery checks. No release dates are promised. See the [maintainer workflow](#maintainer-workflow) and [contributing guide](CONTRIBUTING.md). When citing the software, include Research Memory contributors, *i remember me*, the version used and a link to its release.

[↑ Contents](#contents)

## Appendix · Maintenance and license

### Maintainer workflow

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

### License

[MIT License](LICENSE)

[↑ Contents](#contents)
