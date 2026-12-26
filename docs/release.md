# 1.1.1 安装和升级

在集中模式运行 `hub locations` 核实位置。目录可用仅表示它仍是登记的实体目录，不能证明内容未变或拥有写入权限。首次位置确认由助手引导。本版不自动搬移旧文件、修改授权或提交本地路径。

私库写入响应中断时，工具先核对原仓库、分支和每个受管页面，包括应删除的页面。旧版、部分变化或读取失败都会保留待核记录。核对远端和本地预览后再决定是否重试，不要重新登记研究成果。

## 同一项目下接续一项研究

在已登记的工作目录里，给阅读速度的成果加上 `"direction": "阅读速度"`。两项研究共用的书目单独保存，填写 `"direction": "公共"`。用 `depends` 标出实际用过的书目版本。缺少方向的旧记录保留在原主题下，不自动归入公共资料。不同方向分别命名成果，保留旧版本。调用已安装的命令行工具时，使用下面的参数只读查询或以自己的助手名登记。方向名称不随摘要自动上传。

```text
hub handoff 校园阅读 direction=阅读速度
hub begin Codex 校园阅读 direction=阅读速度
```

## Resume one direction within a project

Add `"direction": "Reading speed"` to results in that direction. Give the shared book list its own item with `"direction": "公共"` (the reserved label for common material). Record its actual version in `depends`. Older items without a direction remain unclassified. Give distinct results different names and preserve older editions. From the registered workspace, use `hub handoff Reading "direction=Reading speed"` to read or `hub begin Codex Reading "direction=Reading speed"` to start work with your own assistant name. Direction names are local and do not automatically appear in shared summaries.

## 数据目录与升级检查

升级后从本地研究进度页打开数据资源与处理规则总目录。检查同主题规则分组、来源标记和下游数量。已有规则页手工改动时先另存再重建。私库预览不包含这份本地目录。

After upgrading, open the local resource and rule catalog from the progress page. Check grouped rules, source flags and downstream counts. Preserve manual edits separately before rebuilding generated views. The private preview excludes the local catalog.

升级后生成本地视图，检查研究进度首页的分主题总览。使用 preview 查看私库摘要总数和待复核数。未批准的主题、文件路径和本地总数不会写入私库总览。无需迁移原记录或改写引用。

既有集中库保留项目、版本、依赖和曾登记任务的身份。升级后核对 hub assistants、hub audit、hub check 以及旧成果的 hub detail。不要把技能文件匹配当作桌面端已经加载。新版本路径改变后须重新核对计划任务。

Use the new CLI to run hub upgrade. Compare the returned backup, registered identities, record lineage and skill files. Recheck scheduled actions after changing CLI paths. No model, remote repository or task registration is required for the offline teaching tests.

## 集中安装

**验收范围**　桌面接续在预设工作区中使用候选技能与独立本地配置，按轮次核对完整记录、摘要、依赖及原输入。未读取个人研究库。真实私库测试只使用独立教学目录，将人工加入的规则补注纳入本地后凭复核回执同步。Windows 离线任务使用额外的一次性触发器核验，保留每日配置。升级后旧任务会拒绝过期入口或不匹配的库标识。摘要预检与调度修复另有回归测试。

**Test scope.** The desktop exercise used a configured workspace, candidate skills and an isolated profile. Each turn was checked against local records, summaries, dependencies and fictional inputs. A separate private repository preserved an independent note through reviewed sync. A one-time trigger tested the Windows offline action alongside its daily schedule. Stale launchers and mismatched identities are rejected. Regression tests cover scheduled profile selection and summary validation.

在 Git 工作树中运行测试时，建议先将 RESEARCH_CHECK_DIR 指向工作树外的独立测试目录。未设置时，集中安装测试会在用户主目录新建随机命名的独立测试目录，保留验收样本。

按首页安装。TGZ 可先用 `npm install --prefix tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-1.1.1.tgz`，再以 tools/node_modules/research-memory-cli/bin/research-memory.js 为安装入口。仅使用一份配置。运行新版本入口 `hub upgrade` 会先备份，再登记独立程序副本，保留旧文件与用户配置。分别核对两个技能的差异，已修改的技能需人工合并。升级不会迁移旧项目。

`hub backup` 将数据库、项目索引、研究规范与主题限制存入记忆目录 backups 的独立子目录。另行复制到安全设备并核对 SHA256。原始文件、个人手写附件和助手配置需分别备份。在全新用户环境运行 `node ./tools/bin/research-memory.js recover "备份子目录绝对路径" "新记忆绝对路径" "新资料库绝对路径"`。只接受可信集中备份，重建页面，解除远端绑定。再安装技能并检查历史、来源及个人配置。恢复后原项目路径未自动迁移。

以下独立模式用于已有项目兼容，勿与集中安装叠加。

## 源码与离线包

运行需要 Node.js 24.14 或更高版本。源码 ZIP 含测试和发行检查器。TGZ 使用随 Node.js 提供的 npm 安装。先对照同一发行页的 SHA256SUMS，检查同名文件哈希，校验失败立即停止。Windows 运行 `Get-FileHash ./research-memory-cli-1.1.1.tgz -Algorithm SHA256 | Format-List`。

在全新的 Windows 文件夹中运行以下命令。源码路线见[首页](../README.md#六安装与日常使用)。

```powershell
npm.cmd install --prefix ./tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-1.1.1.tgz
$tool = (Resolve-Path ./tools/node_modules/research-memory-cli).ProviderPath
node "$tool/examples/handoff.js"
New-Item -ItemType Directory my-study -ErrorAction Stop | ForEach-Object {
    Set-Location -LiteralPath $_.FullName
    node "$tool/bin/research-memory.js" init --library --assistants
    node .research-memory/tool/bin/research-memory.js status
}
```

For macOS or Linux, verify the matching checksum using `shasum -a 256` or `sha256sum` first. Run inside a new folder. After installation use the same project-local commands as on Windows.

```sh
npm install --prefix ./tools --offline --ignore-scripts --no-audit --no-fund ./research-memory-cli-1.1.1.tgz
node ./tools/node_modules/research-memory-cli/examples/handoff.js
mkdir my-study && cd my-study && node ../tools/node_modules/research-memory-cli/bin/research-memory.js init --library --assistants
node .research-memory/tool/bin/research-memory.js status
```

The two skills are installed within the project. No global installation is required. To connect a private repository, follow the [private sync guide](cli.md#私库接入).

## 升级已有项目

1. 暂停所有写入，核对旧版 `status`、`check`，执行 `backup`，另存原始资料、已有成果和项目指令。保留旧版安装包。先在项目副本上试验，切勿重新初始化。
2. 核对绑定，使用 `disconnect` 暂停原有自动同步。用新版发行包内的 CLI 检查旧库。只使用外部 CLI 的项目可直接切换。已安装项目工具时，将旧 `.research-memory/tool` 完整另存并移出原处，保留同级数据库和冻结目录。
3. 在研究根目录运行 `node "$tool/bin/research-memory.js" setup`，手工合并原有 AGENTS.md 和新版项目指令。若安装失败，保留失败目录并把旧工具放回原位置。
4. 确认项目内 `--version` 为 1.1.1。旧项目不自动扩大共享范围。核对既有 share 摘要和标签后，确认根目录不存在 library，再运行 `node .research-memory/tool/bin/research-memory.js build --library`。无需双目录时只运行 build。
5. 核对 `history`、`check`、冻结成果及预览。重新授权前检查新生成的栏目、链接和已有远端目录，避免占用他人路径。

For upgrades, pause writers, back up the entire project, disconnect automatic sync and test on a copy. Preserve the old tool directory outside the project, run the new CLI's `setup`, merge instructions manually, and review all shared fields and categories before `build --library`. Do not run init again.

## 验收与发布

在干净源码目录运行 `node scripts/audit-release.js` 和 `node --test`。教学案例使用虚构数据和 CLI 身份标签。模型自主执行、宿主权限和 GitHub 远端结果需要单独实测。安装及协作排错见[助手说明](assistants.md)，历史变更见[更新记录](../CHANGELOG.md)。
