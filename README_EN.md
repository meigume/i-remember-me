# i remember me

**A month later, I still remember what I’m an expert in.**

I remember why three rows disappeared, which year I used and which table to rerun when the definition changes.

**Two skills, two local folders and an optional private GitHub repository. Keep your research rules and progress across assistants.**

Start with Codex, continue in DSH, then ask Antigravity to change one assumption. Next month, pick up where you left off.

> **v1.1.1** · Start offline. [Connect an assistant](docs/assistants.md) · See chapter 28 for test coverage.

## One book list, two research questions

**Choose where to read data and where to save results separately.** The first task can register the current folder. Confirm the project folder first and ask separately for each independent direction. In central mode, run `hub locations` to check registered folders locally. Resolve unavailable paths before writing. Keep the list private because it contains local paths.

**Record a shared rule once. Keep each study’s decisions and progress separate.**

Imagine two studies of campus reading. One measures reading speed. The other examines book preferences. A reader logged a title but no reading time. Do you keep the entry?

```mermaid
flowchart TD
    M["Personal research memory"]
    G["Shared across projects"]
    P["Project · Campus reading"]
    Q["Project · Campus travel"]
    S["Reading speed"]
    T["Book preferences"]
    U["Commute time"]
    M --> G
    G -->|Shared rules| P
    G -->|Shared rules| Q
    P --> S
    P --> T
    Q --> U
    S --> X["No duration, omit from speed estimates"]
    T --> Y["Valid title, count the selection"]
```

| Memory level | What to record | Who can reuse it |
| --- | --- | --- |
| Across projects | Data sources, common processing rules, geographic codes and research methods | All projects |
| Project | Background, key references, base data, shared variables and a list of studies | Every study in the project |
| Individual study | Hypotheses, variables, sample choices, decisions, regression results, failed attempts, versions and next steps | That study |

Keep the original entry. When you say “Continue the book preferences study,” the assistant can see why the title still counts. **Shared means reusable within your own research.** All three levels fit in one local memory folder.

> This is a fictional example. Give each study a name and select it when resuming work. The local table lists results and review alerts by study. Study names stay local by default. [See an example](docs/release.md)

**Examples of assistant handoffs**

**Can you still use last month's table?** The local progress page groups results by topic and shows how many have registered files or need review. The private repository counts only approved summaries. Local topic names and counts of unshared results stay off that page.

**Which tables need review when a rule changes?** Open the local resource and rule catalog from the progress page. Find a result by tag, check its sources, rule and downstream count, then follow its link for evidence. Identical rules are grouped within each topic. Counts include only recorded dependencies. Links to earlier editions stay with those editions.

**Why did the total rise from 10 to 18?** In the teaching test, Codex records a contract worth 10. DSH adds one worth 8 with no signing date. Antigravity groups by announcement year. Codex checks the difference. The extra 8 comes from including a previously undated contract. The original result stays available.

**Desktop handoff.** In a separate reading exercise, Codex set the grouping rule. DSH found a fivefold gap per entry. Antigravity reused the same groups and found a 3.28-fold gap per hour. Codex reproduced both results. All four records and summaries stayed local.

Review a source change once. `check` shows the decision and alerts you again if the file changes. [Review instructions](docs/cli.md)

[中文](README.md) · [Install](#2-getting-started) · [Status](#28-verification-and-limits) · [MIT](LICENSE)

**Contents**

[1 Overview](#1-overview) 01–05　·　[2 Getting started](#2-getting-started) 06–10　·　[3 Research workflow](#3-research-workflow) 11–15　·　[4 Long term maintenance](#4-long-term-maintenance) 16–19　·　[5 Privacy and security](#5-privacy-and-security) 20–23　·　[6 Design and development](#6-design-and-development) 24–29

## 1 Overview

### 1 Why this exists

We use this system in our daily research and want to share it with other researchers.

Daily work uses the personal edition. The common core is being evaluated separately. A study can take months. The next assistant needs the reasons for earlier choices, evidence and an actionable next step.

### 2 Two skills and two folders

| Material | Shared memory | Local library |
| --- | --- | --- |
| Complete records | ✅ | ❌ |
| Sources and paths | ✅ | ❌ |
| History and dependencies | ✅ | ❌ |
| Handoffs | ✅ | ❌ |
| Processing rules | Full | Sanitized |
| Progress | Full | Sanitized |
| Reading notes | ✅ | ✅ |
| Literature and graph | ✅ | ✅ |
| Ideas | ✅ | ✅ |
| Raw microdata | ❌ | ❌ |

All projects share these folders. Originals stay in their existing locations. The library receives approved summaries. Only the subset cleared for upload can reach GitHub.

### 3 How it works

```mermaid
flowchart TD
    A["Researcher"]
    B["Codex"]
    C["DSH"]
    D["Compatible assistants"]
    E["research-memory"]
    F["project-memory"]
    G["Shared memory · SQLite and Markdown"]
    H["Six-section library"]
    I["Private GitHub repository"]
    J["Existing research folders"]
    A --> B
    A --> C
    A --> D
    B --> F
    C --> F
    D --> F
    F <--> E
    E <--> G
    E --> H
    H --> I
    E <--> J
```

The three layers handle tasks, manage records and store research. Chapter 15 explains synchronization limits.

### 4 How the skills work together

[research-memory](skills/research-memory/SKILL.md) records decisions. [project-memory](skills/project-memory/SKILL.md) organizes their context.

| Function | `research-memory` | `project-memory` |
| --- | --- | --- |
| Shared memory | ✅ | ❌ |
| Locate active project | ✅ | Assists |
| Processing rules | ✅ | Assists |
| History and dependencies | ✅ | ❌ |
| Detect concurrent edits | ✅ | ❌ |
| Redaction and sync | ✅ | ❌ |
| Reading notes | Assists | ✅ |
| Research ideas | Assists | ✅ |
| Literature links | Assists | ✅ |
| Project structure | Assists | ✅ |
| Select durable findings | Assists | ✅ |

### 5 A real handoff

Two assistants worked on one study in the personal edition. Identifying details have been removed.

| Time | What happened |
| --- | --- |
| 14:44 | DSH opened a task and read shared memory |
| 14:52 | Codex finished a quality check |
| Next | DSH detected a change |
| Next | DSH refreshed and read the new work |
| 15:00 | DSH saved its findings |
| 15:01 | DSH synced the private repository |
| 15:08 | Codex completed another update |

![Teaching handoff](docs/demo/handoff.gif)

The animation uses [legacy CLI examples](examples/handoff.js), fictional data and assistant labels. In a separate desktop test, DSH found the project and reused a 15-minute threshold. The groups averaged 5 and 2 trials per month, a ratio of 2.5. Three approvals later, memory was saved but the summary was missing. The new CLI checks requested summaries.

## 2 Getting started

### 6 Ask an assistant to install

> Install i remember me from this README. Explain the two folders, ask where to put them and the skills, check existing settings and stop on conflicts. Verify offline first, then tailor it to my research. Do not connect a remote without approval.

Download the package and checksum list from the same release. Verify SHA256 before installation.

[Source ZIP v1.1.1](https://github.com/meigume/i-remember-me/releases/download/v1.1.1/research-memory-1.1.1-source.zip) · [Offline TGZ](https://github.com/meigume/i-remember-me/releases/download/v1.1.1/research-memory-cli-1.1.1.tgz) · [Checksums](https://github.com/meigume/i-remember-me/releases/download/v1.1.1/SHA256SUMS-1.1.1.txt) · [Release](https://github.com/meigume/i-remember-me/releases/tag/v1.1.1) · [中文](README.md)

### 7 Installation and manual setup

<details>
<summary>Show details and examples</summary>

```mermaid
flowchart TD
    A["Give AI the project link"]
    B["Check environment"]
    C["Choose folders"]
    D["Create memory"]
    E["Create library"]
    F["Install both skills"]
    G["Enable private sync?"]
    H["Create or bind with approval"]
    I["Stay local"]
    J["Configure and verify"]
    K["Start research"]
    A --> B
    B --> C
    C --> D
    C --> E
    D --> F
    E --> F
    F --> G
    G --> H
    G --> I
    H --> J
    I --> J
    J --> K
```

Install [Node.js](https://nodejs.org/en/download) 24.14 or newer. Place the ZIP and checksum list in an empty folder. Use Windows PowerShell.

```powershell
node --version
Get-FileHash ./research-memory-1.1.1-source.zip -Algorithm SHA256
Get-Content -Encoding UTF8 ./SHA256SUMS-1.1.1.txt
```

Continue only if the matching hash agrees. This example creates two new folders in your home. Replace the last path with an existing global skills folder recognized by your client. Repeat that line for each distinct skills directory.

```powershell
Expand-Archive ./research-memory-1.1.1-source.zip ./tools -ErrorAction Stop
node ./tools/bin/research-memory.js install "$HOME/ResearchMemory" "$HOME/ResearchLibrary"
if ($LASTEXITCODE) { throw "Install stopped" }
$cfg = Get-Content -Raw -Encoding UTF8 "$HOME/.i-remember-me/config.json" | ConvertFrom-Json
node $cfg.cli hub status
node $cfg.cli hub skills "$HOME/.agents/skills"
```

Review skill conflicts manually. Follow [assistant setup](docs/assistants.md) in a fresh session. Check for both skills, current 0 and two distinct entries. Only with approval initialize a private repository and follow the [sync guide](docs/cli.md).

| Location | Example |
| --- | --- |
| Shared memory | ResearchMemory |
| Local library | ResearchLibrary |
| Original projects | Existing disks and folders |
| Private repository | Choose your own |

| Setting | Use |
| --- | --- |
| Memory location | Find full records |
| Library | Find summaries |
| Remote | Verify destination |
| Registry | Resolve project folders |
| Preferences | Read preferences |
| Privacy | Restrict sharing |
| Sync | Schedule batches |
| Backups | Restore history |
| Versions | Review upgrades |

Configuration holds storage locations and restricted topics. SQLite holds project mappings and remote state. Backups live under memory by default.

```mermaid
flowchart TD
    A["Open any folder"]
    B["Read skills"]
    C["Read config"]
    D["Find memory"]
    E["Find library"]
    F["Look up project"]
    G["Unique"]
    H["Ambiguous or unavailable"]
    I["Missing"]
    J["Resume"]
    K["Ask user"]
    L["Check for new work"]
    A --> B
    B --> C
    C --> D
    C --> E
    C --> F
    F --> G
    F --> H
    F --> I
    G --> J
    H --> K
    I --> L
```

</details>

### 8 Make it your own

<details>
<summary>Show details and examples</summary>

Use the defaults or ask the assistant to walk through one question at a time. Put rules in preferences.md under memory, outside program code.

| Question | Customize |
| --- | --- |
| Field of research? | Record templates |
| Reading habits? | Reading format |
| How do you capture ideas? | Idea management |
| Typical data workflows? | Data records |
| Project habits? | Folders and progress |
| Standing rules? | Assistant instructions |
| What must stay offline? | Privacy limits |

</details>

### 9 Bring in existing work

<details>
<summary>Show details and examples</summary>

**Check confidentiality, rights and compliance before import.** Exclude restricted or unauthorized material. Local storage does not mean local inference. Plugins, cloud models and manual operations can expose data. The following intake design requires manual review today.

| Source | Assisted review |
| --- | --- |
| Word and PDF | Questions and findings |
| Stata, Python, R | Variables and rules |
| Excel, CSV, DTA | Fields and samples |
| Markdown, Obsidian | Ideas and evidence |
| Zotero | Metadata and notes |
| Prior chats | Decisions and tasks |
| Existing repositories | Structure and history |

```mermaid
flowchart TD
    A["Choose scope"]
    B["Inspect read-only"]
    C["Identify material"]
    D["Review allowed history"]
    E["Cross-check"]
    F["Conflicts"]
    G["Resolve"]
    H["Draft"]
    I["Approve"]
    J["Memory"]
    K["Library"]
    L["Authorized sync"]
    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    E --> H
    H --> I
    I --> J
    I --> K
    K --> L
```

</details>

### 10 First handoff

In a study folder, ask Codex to record a hypothesis about search time and trial counts with budget as a confounder, locally only. In a new DSH session ask what evidence is missing. Compare with views/README.md in memory.

To update both folders, explicitly allow a sanitized local summary without pushing. Verify delivery.summary, check and status.

## 3 Research workflow

### 11 The six-section library

| Section | Contents | Maintenance |
| --- | --- | --- |
| Graph | Connections | Verified edges |
| Reading | Questions, methods, limits | Notes and index |
| Literature | Debates and gaps | Add evidence |
| Ideas | Hypotheses | Link readings |
| Projects | Design and progress | Update records |
| Data | Sources and rules | Trace inputs |

```mermaid
flowchart TD
    A["Reading"]
    B["Literature"]
    C["Graph"]
    D["Ideas"]
    E["Projects"]
    F["Data"]
    A --> B
    A --> C
    B --> D
    C --> D
    D --> E
    E <--> F
    E --> D
    D --> A
```

[Browse the template](templates/library/README.md) · Only verified literature connections enter the graph.

### 12 From idea to paper

<details>
<summary>Show details and examples</summary>

```mermaid
flowchart TD
    A["Question"]
    B["Idea"]
    C["Reading"]
    D["Evidence"]
    E["Project"]
    F["Data"]
    G["Analysis"]
    H["Writing"]
    I["Archive"]
    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    G --> D
    F --> E
    I --> B
```

Record ideas first. Link literature and data as the study matures. Discussions alone need no new project.

</details>

### 13 Automatic maintenance

<details>
<summary>Show details and examples</summary>

**Focus on the question. Let AI keep track of how the work unfolded.**

| Stage | Intended assistant action |
| --- | --- |
| New session | Locate project |
| Task intake | Read decisions |
| Before processing | Check inputs |
| During work | Check concurrent changes |
| Correction | Trace impact |
| Completion | Save findings |
| Before delivery | Check both folders |
| After delivery | Sync as authorized |
| Resume | Review changes |

```mermaid
flowchart TD
    A["Task"]
    B["Locate"]
    C["Read rules"]
    D["Check history"]
    E["Research"]
    F["Refresh"]
    G["Conflict"]
    H["Ask"]
    I["Save"]
    J["Memory"]
    K["Library"]
    L["Verify"]
    M["Sync"]
    N["Deliver"]
    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> E
    F --> I
    I --> J
    I --> K
    J --> L
    K --> L
    L --> M
    M --> N
```

</details>

### 14 Working with several assistants

<details>
<summary>Show details and examples</summary>

| Scenario | Design |
| --- | --- |
| Concurrent reads | Allow reads |
| Separate projects | Work independently |
| Separate findings | Refresh and save |
| Changed rule | Recheck |
| Concurrent writes | Block conflicting reservations |
| Handoff | Read updates |
| Conflicting findings | Keep both and ask |
| Interruption | Keep open tasks |
| Connection lost during a private sync | Read back every managed page and pause if the result is uncertain |

```mermaid
flowchart TD
    A["Researcher"]
    B["Codex"]
    C["DSH"]
    D["Others"]
    E["Memory"]
    F["Reserve"]
    G["Review versions"]
    H["Conflict"]
    I["Merge safe changes"]
    J["Preserve both"]
    K["Resolve"]
    L["Library"]
    M["Private repository"]
    A --> B
    A --> C
    A --> D
    B <--> E
    C <--> E
    D <--> E
    E --> F
    F --> G
    G --> H
    H --> I
    H --> J
    J --> K
    I --> L
    K --> L
    L --> M
```

Reservations coordinate participating tasks only. External editors can still change files.

</details>

### 15 Two-way sync and batching

<details>
<summary>Show details and examples</summary>

These diagrams describe the target. Today the tool sends approved summaries and retrieves remote differences for review. Manual edits to managed pages stop regeneration until reviewed.

```mermaid
flowchart TD
    A["User"]
    B["Private repository"]
    C["Local library"]
    D["Memory"]
    E["Codex"]
    F["DSH"]
    G["Review conflicts"]
    H["Safe update"]
    I["Keep both and ask"]
    A <--> B
    A <--> C
    B <--> C
    C <--> D
    D <--> E
    D <--> F
    C --> G
    G --> H
    G --> I
```

| Record | Memory | Library |
| --- | --- | --- |
| Project | Original name | Approved title |
| Idea | Discussion | Outline |
| Data | Paths and checks | Source description |
| Rules | Method and basis | Sanitized rule |
| Progress | Handoffs | Next steps |
| History | Full chain | Milestones |
| Questions | Exceptions | Open questions |

```mermaid
flowchart TD
    A["Change"]
    B["Identify"]
    C["History"]
    D["Classify"]
    E["Memory"]
    F["Library"]
    G["Restrict"]
    H["Remote"]
    I["Check"]
    J["Conflicts"]
    K["Complete"]
    L["Review"]
    A --> B
    B --> C
    C --> D
    D --> E
    D --> F
    D --> G
    E <--> F
    F <--> H
    E --> I
    F --> I
    I --> J
    J --> K
    J --> L
```

| Action | Target behavior |
| --- | --- |
| Rename | Preserve ID |
| Edit notes | Refresh links |
| Add idea | Create record |
| Obsidian edit | Review before import |
| Move | Remap |
| Delete note | Keep history and ask |
| Edit rule | Trace impact |
| Lost identifier | Ask if ambiguous |

With auto sync authorized, routine summaries batch for 30 minutes. Delivery summaries can sync immediately. Run `hub sync-due` or [opt into Windows scheduling](docs/assistants.md). Check `hub sync-status` and verify the remote before resuming an uncertain submission.

</details>

## 4 Long term maintenance

### 16 Versions

<details>
<summary>Show details and examples</summary>

Each item has its own revision chain. Exact duplicates are skipped. Formatting changes require review. Freezing is a target for centralized mode.

```mermaid
flowchart TD
    A["Edition 1"]
    B["Edition 2"]
    C["Edition 3"]
    D["Edition 4"]
    E["Freeze draft"]
    F["Edition 5"]
    G["Freeze submission"]
    H["Revise"]
    A --> B
    B --> C
    C --> D
    C --> E
    D --> F
    F --> G
    F --> H
```

</details>

### 17 Dependencies and impact

Which tables need review after a date rule changes? The tool can trace registered dependencies only.

```mermaid
flowchart TD
    A["First-year rule changes"]
    B["Institutions"]
    C["County dates"]
    D["City dates"]
    E["County panel"]
    F["City panel"]
    G["Baseline"]
    H["Robustness"]
    I["Tables"]
    J["Findings"]
    A --> B
    B --> C
    B --> D
    C --> E
    D --> F
    E --> G
    F --> H
    G --> I
    H --> I
    I --> J
```

<details>
<summary>Dependencies and status</summary>

| Output | Record these dependencies |
| --- | --- |
| Rules | Sources and definitions |
| Clean data | Inputs and code |
| Variables | Formula and inputs |
| Regression | Data and model |
| Tables | Results and scripts |
| Text | Citations and results |
| Conclusions | Evidence and limits |

| Status | Meaning |
| --- | --- |
| Current | No known change |
| Review | Changed inputs |
| Trial | Exploratory |
| Frozen | Fixed milestone |
| History | Superseded |
| Conflict | Unresolved conflict |

</details>

### 18 Evidence and corrections

<details>
<summary>Show details and examples</summary>

**Remember who you were. Give yourself room to revise what you once believed.**

| Evidence | Meaning | Example |
| --- | --- | --- |
| Decision | Chosen rule | Registration year |
| Verified file | Checked | Sample count |
| Literature | Original checked | Published finding |
| Estimate | Executed | Negative coefficient |
| Hypothesis | Untested | Lower search costs |
| AI inference | Tentative | Boundary change |
| Unresolved | Weak evidence | Conflicting dates |
| Withdrawn | Abandoned | Retired measure |

```mermaid
flowchart TD
    A["New information"]
    B["Source"]
    C["User"]
    D["Files"]
    E["Literature"]
    F["Hypothesis"]
    G["Decision"]
    H["Check"]
    I["Pending"]
    J["Sufficient?"]
    K["Verified"]
    L["Record"]
    M["Test"]
    N["New evidence"]
    O["Reassess"]
    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    C --> G
    D --> H
    E --> H
    F --> I
    H --> J
    J --> K
    J --> I
    G --> L
    K --> L
    I --> M
    M --> H
    L --> N
    N --> O
    O --> L
```

| Conflicting sources | Response |
| --- | --- |
| New instruction | Revise and preserve |
| Chat and code | Inspect outputs |
| Text and program | Flag mismatch |
| Studies disagree | Compare conditions |
| Guess and data | Revise guess |
| Abandoned metric | Do not revive |
| New evidence | Trace changes |

</details>

### 19 Backups and recovery

<details>
<summary>Show details and examples</summary>

| Type | Contents | Trigger and status |
| --- | --- | --- |
| Incremental | Changes | Daily, planned |
| Full | Database and preferences | Weekly check on daily |
| Before operations | Prior state | Upgrade, otherwise manual |
| Milestone | Outputs and sources | Planned for hub |
| Git history | Approved summaries | On sync |

| Issue | Recovery |
| --- | --- |
| Wrong rule | Review and revise |
| Lost idea | Inspect backup |
| Database damage | Recover separately |
| Remote edit | Review commits |
| New device | Recheck paths and remote |
| Failed upgrade | Retain prior core and settings |

```mermaid
flowchart TD
    A["Research"]
    B["Memory"]
    C["Incremental"]
    D["Full"]
    E["Before changes"]
    F["Separate location"]
    G["Verify"]
    H["Recover"]
    I["Approved summaries"]
    J["Private repository"]
    A --> B
    B --> C
    B --> D
    B --> E
    C --> F
    D --> F
    E --> F
    F --> G
    G --> H
    B --> I
    I --> J
```

Use hub backup and copy it to a secure device. Originals need separate backup. Restore into fresh folders with sync disabled. [Guide](docs/release.md)

</details>

## 5 Privacy and security

### 20 Where does my data go

| Material | Local | Private GitHub repository |
| --- | --- | --- |
| Raw microdata | ✅ | ❌ |
| Sensitive company data | ✅ | ❌ |
| Unpublished manuscripts | ✅ | ❌ |
| Complete research memory | ✅ | ❌ |
| Sanitized rules | ✅ | Optional |
| Sanitized progress | ✅ | Optional |
| Tools and examples | ✅ | Optional |

### 21 Privacy levels

<details>
<summary>Show details and examples</summary>

| Level | Examples | Memory | Library | Private GitHub |
| --- | --- | --- | --- | --- |
| Public | Policy | ✅ | ✅ | ✅ |
| Routine | Notes | ✅ | ✅ | ✅ |
| Internal | Design | ✅ | Sanitized | Sanitized |
| Sensitive | Microdata | Rules only | ❌ | ❌ |
| Prohibited | Classified or unauthorized | ❌ | ❌ | ❌ |

✅ means permitted with approval. These levels guide use. Automated checks cannot detect all sensitive content. Restrict topics via privateTopics. Do not sync uncertain material.

</details>

### 22 Approvals

<details>
<summary>Show details and examples</summary>

| Action | Extra approval |
| --- | --- |
| Read existing records | ❌ |
| Save ideas | ❌ |
| Record approved progress | ❌ |
| Save rule revisions | ❌ |
| Sync approved summaries | ❌ |
| Scheduled backup | ❌ |
| Delete history | ✅ |
| Overwrite originals | ✅ |
| Relax privacy | ✅ |
| Resolve conflicts | ✅ |
| Publish | ✅ |
| Expand permissions | ✅ |

This assumes existing authorization. Native approvals remain in effect. Counts depend on the client.

</details>

### 23 Security and responsibility

Originals remain in their existing folders. Check rights, confidentiality and model settings. Local storage and private repositories cannot eliminate disclosure risks. Never commit entire folders. Process sensitive rows locally and share only necessary aggregates. [Security](SECURITY.md)

## 6 Design and development

### 24 Design philosophy

**Remember who you were. Give yourself room to revise what you once believed.** A record should explain a choice and allow new evidence to change it.

### 25 Inspiration from OpenViking

<details>
<summary>Show details and examples</summary>

[OpenViking](https://github.com/volcengine/OpenViking) inspired layered reading. Begin with an index, open summaries, then consult evidence as needed. This focused research workflow uses SQLite and Markdown without a separate memory service.

</details>

### 26 Customize the system

<details>
<summary>Show details and examples</summary>

Start with reading habits, rules and disclosure limits. Adapt templates with an assistant. This is the intended common core. The personal environment has not switched.

| Component | Personal | Open source |
| --- | --- | --- |
| research-memory | Same | Same |
| project-memory | Same | Same |
| Core | Same | Same |
| SQLite schema | Same | Same |
| History and links | Same | Same |
| Two-way sync | Same | Same |
| Six sections | Customized | Defaults |
| Paths | Personal | User-defined |
| Remote | Private | Own repository |
| Rules | Personal | Custom |
| Records | Existing | Empty |
| Materials | Personal | Local |

```mermaid
flowchart TD
    A["Core"]
    B["research-memory"]
    C["project-memory"]
    D["CLI"]
    E["Template"]
    F["Install"]
    G["Personal"]
    H["Other users"]
    I["Own data"]
    J["User data"]
    K["Issues"]
    L["Generalize"]
    M["Redact and test"]
    N["Release approval"]
    A --> B
    A --> C
    A --> D
    A --> E
    B --> F
    C --> F
    D --> F
    E --> F
    F --> G
    F --> H
    G --> I
    H --> J
    G --> K
    K --> L
    L --> M
    M --> N
    N --> A
```

| Change | Eligible for public release |
| --- | --- |
| Retrieval | ✅ |
| Collaboration | ✅ |
| Sync | ✅ |
| Fewer prompts | ✅ |
| Dependencies | ✅ |
| Fixes | ✅ |
| Research data | ❌ |
| Unpublished ideas | ❌ |
| Paths and accounts | ❌ |
| Personal rules | ❌ |

</details>

### 27 Upgrades without overwriting customizations

<details>
<summary>Show details and examples</summary>

**Core upgrades preserve custom settings.** Run hub upgrade from the new package. It backs up first and retains old code, preferences and records. Edited skills stop installation for manual review. Existing project migrations require separate review. [Upgrades](docs/release.md)

</details>

### 28 Verification and limits

<details>
<summary>Show details and examples</summary>

| Status | Meaning |
| --- | --- |
| ✅ | Verified in actual research |
| 🧪 | Implemented, field testing pending |
| 🚧 | In progress |
| 📋 | Planned |
| ⚠️ | Conditional |

| Centralized feature | Codex | DSH | Antigravity | Other assistants |
| --- | --- | --- | --- | --- |
| Discovery | 🧪 | 🧪 | 🧪 | ⚠️ |
| Maintenance | 🧪 | 🧪 | 🧪 | ⚠️ |
| Two-way sync | 🚧 | 🚧 | 🚧 | 🚧 |
| Concurrency | 🧪 | 🧪 | ⚠️ | ⚠️ |
| Automatic private sync | ⚠️ | ⚠️ | ⚠️ | ⚠️ |

The desktop exercise used fictional data, workspace instructions and an isolated CLI launcher. The prompts named the project without giving a path or naming a skill. Unconfigured global discovery and approval counts depend on the client. In a separate private test repository, an independent edit blocked sync. After review, the note was preserved and 12 pages matched on readback. A Windows offline task ran on a timed trigger. See [test scope](docs/release.md).

**P0 · Release targets**

| No. | Core capability | Target and status |
| --- | --- | --- |
| 1 | Two skills | Global setup |
| 2 | Central store | SQLite, Markdown and index |
| 3 | Two folders | Approved updates |
| 4 | Shared config | Set once |
| 5 | Library | Templates |
| 6 | Private repository | User creates, CLI binds |
| 7 | Batching | ⚠️ Optional Windows scheduling, explicit authorization required |
| 8 | Discovery | Names and aliases |
| 9 | Collaboration | ✅ Handoff verified in an isolated teaching workspace |
| 10 | Privacy | Validation and review |
| 11 | Revisions | Per-item history |
| 12 | Guided install | New user trial pending |
| 13 | Custom settings | Stops on conflicts |
| 14 | Recovery | Fresh profile |
| 15 | Common core | Replica checked, not switched |

**P1 · Follow-up work**

| No. | Feature |
| --- | --- |
| 1 | Full two-way sync |
| 2 | Import manual edits |
| 3 | Full dependency tracing |
| 4 | Freeze milestones |
| 5 | Evidence and corrections |
| 6 | Historical import |
| 7 | Personalized setup |
| 8 | Incremental backup and migration |
| 9 | Advanced conflicts |
| 10 | Fewer approvals |

**P2** · Cross-project suggestions, weekly and monthly reports, reminders and additional clients.

```mermaid
flowchart TD
    A["Homepage"]
    B["Assistant"]
    C["Setup"]
    D["Folders"]
    E["Private binding"]
    F["Codex idea"]
    G["DSH rules"]
    H["Update both"]
    I["Batch sync"]
    J["New session"]
    K["Resume"]
    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K
```

</details>

### 29 MIT license

[MIT license](LICENSE)
