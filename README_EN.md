# i remember me

**A month later, I still remember what I’m an expert in.**

I also remember why three rows disappeared from a table and which results to rerun when a definition changes.

Read a paper with Codex today. Develop an idea with DSH tomorrow. Next month, another assistant that can read the project instructions and run local tools can pick up the same rules and progress.

[Download v0.2.0 ZIP](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/research-memory-0.2.0-source.zip) · [Checksums](https://github.com/meigume/i-remember-me/releases/download/v0.2.0/SHA256SUMS-0.2.0.txt) · [Release and offline package](https://github.com/meigume/i-remember-me/releases/tag/v0.2.0) · [中文](README.md)

**Contents**　[1. Storage](#1-storage) · [2. Workflow](#2-workflow) · [3. Handoffs](#3-handoffs) · [4. Privacy](#4-privacy) · [5. Getting started](#5-getting-started) · [6. Inspiration and license](#6-inspiration-and-license)

## 1. Storage

**The current v0.2.0 download** includes the [research-memory](skills/research-memory/SKILL.md) skill. Start with one project folder. A private GitHub repository is optional.

| Location | Contents | Purpose |
|---|---|---|
| Local shared memory `.research-memory` | Decisions, rules, sources, revisions and dependencies | Resume work and check what a change affects |
| Local library `.research-memory/views/library` | Six sections generated from records | Browse notes and progress |
| Optional private GitHub repository | Approved summaries and commit history | Review across devices or with collaborators |

**The next version is in testing.** It pairs `project-memory` for organizing ideas with `research-memory` for records and handoffs. It keeps full records in `.research-memory` and adds a separate `library` folder for reviewing sanitized summaries before syncing. These changes are not in the current download.

## 2. Workflow

Record a paper’s evidence and limitations, link a hypothesis to it, then document sample selection and deduplication. When a rule changes, follow the links to the tables that need review.

```mermaid
flowchart TD
    A["Research question"] --> B["Codex or DSH reads earlier rules"]
    B --> C["Record findings, evidence and dependencies"]
    C --> D["Local shared memory"]
    D --> E["Six-section library"]
    D -->|"Resume later"| B
    D -->|"Approved summaries only, with permission"| F["Private GitHub repository"]
```

[Library template](templates/library/README.md) · Knowledge graph · Close reading · Literature connections · Ideas · Projects · Data resources

![From reading notes to a project using teaching data](docs/demo/library.gif)

## 3. Handoffs

**What happens when two assistants work on the same project?** This timeline comes from a real collaboration with identifying details removed.

| Time | Event |
|---|---|
| 14:44 | DSH read the rules and started comparing periods. |
| 14:52 | Codex saved a check of missing records. |
| Before saving | DSH noticed the change, refreshed and read the new findings. |
| 15:00 | DSH saved its analysis alongside the earlier check. |
| 15:01 | With approval, DSH synced and verified the private records. |

In a separate desktop trial of the candidate, the user supplied only a study name and question. DSH located the study from another directory and reused the 15-minute threshold. The two groups averaged 5 and 2 trials per month, a ratio of 2.5. Budget differences could explain the association.

No path clarification was needed. Writing outside the workspace required three approvals. Shared memory was updated, the separate summary folder was unchanged, and nothing was pushed.

## 4. Privacy

| Material | Local | Your private repository | This public repository |
|---|---|---|---|
| Raw microdata, sensitive details, unpublished papers | Original files | No automatic upload | Not collected |
| Full records, paths, internal notes | Shared memory | No automatic sync | Not collected |
| Approved summaries of notes, progress and rules | Preview | Sync with permission | Not collected |
| Tools, templates and fictional examples | After download | No sync needed | Public |

The record tool runs offline. Cloud assistants, plugins and manual Git commits can still transmit data. Process sensitive rows locally and share only necessary aggregates. Keep a separate backup. [Security guidance](SECURITY.md)

## 5. Getting started

### Ask an assistant

Open an empty folder and send the release link above with this request.

> Install i remember me v0.2.0. Check for Node.js 24.14 or newer, download the source ZIP and checksum list, and stop if the hash differs. Extract the archive, create my-study beside it and run init --library --assistants there using bin/research-memory.js from the archive. Verify status and the six sections. Do not overwrite files, change global settings or connect a remote.

### Install manually

Install [Node.js](https://nodejs.org/en/download) 24.14 or later. Download the ZIP and checksums into an empty folder. Open Windows PowerShell there.

```powershell
node --version
Get-FileHash ./research-memory-0.2.0-source.zip -Algorithm SHA256
Get-Content -Encoding UTF8 ./SHA256SUMS-0.2.0.txt
```

Continue only if the ZIP hash matches the corresponding line. For existing projects, see the [upgrade guide](docs/release.md).

```powershell
Expand-Archive ./research-memory-0.2.0-source.zip ./tools
node ./tools/examples/library/demo.js
New-Item -ItemType Directory my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node ../tools/bin/research-memory.js init --library --assistants
    node .research-memory/tool/bin/research-memory.js status
}
```

The demo runs separately. Look for `current: 0` and an empty `open` list. Open `.research-memory/views/library/README.md` to see the six sections. Generated pages use Chinese labels.

### Try a handoff

Open **my-study** in Codex. Check that it reads `AGENTS.md` and ask it the following.

> Record a hypothesis that faster searches might lead teams to run more trials. Note what evidence is missing. Keep it local.

Open the same project in a fresh DSH session. Ask “What was the hypothesis and what evidence is missing?” Compare the answer with `.research-memory/views/README.md`.

[Assistant setup](docs/assistants.md) · [Private sync and commands](docs/cli.md) · [Other installation methods](docs/release.md)

## 6. Inspiration and license

[OpenViking](https://github.com/volcengine/OpenViking) inspired the layered reading approach. Start with an index and open evidence as needed. No separate memory server is required.

[MIT license](LICENSE)
