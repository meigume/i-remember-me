# Research Memory

[中文首页与架构图](README.md#核心架构) · [MIT License](LICENSE) · [CLI](docs/cli.md) · [Security](SECURITY.md)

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
npm.cmd install --prefix ./memory-tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-0.1.0-rc.3.tgz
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

Each item in a topic starts at edition 1. Use `edition TOPIC ITEM NUMBER` to retrieve earlier work. Keep the numeric record IDs in `previous` and `depends` for provenance. Run `impact ID` to inspect references and downstream results. Assign immutable labels with `tag`. Use `freeze` to preserve the registered files and records together. Backups include frozen evidence but exclude ordinary working files. Protect the database and backup directory like the original research data.

You can register a project locally with `register StudyA` and look it up from another folder with `locate StudyA`. Run `preflight` in its root before writing. For an existing rc.2 installation, [review the upgrade steps](docs/release.md#升级已有项目) before replacing a project tool. Each private repository can host separate project folders. Review the progress page, rules and individual records with `preview` before syncing.

The optional [assistant skill](skills/research-memory/SKILL.md) relies on actual CLI calls. Audit signals cover only instrumented writes. GitHub support is experimental, disabled by default and restricted to initialized private repositories. Review every shared field before enabling sync. This release candidate ships Chinese CLI messages and documentation. See [release notes](docs/release.md) for test coverage and limitations.

[MIT](LICENSE)
