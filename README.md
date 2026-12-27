<div align="center">

# cc-switch-linux

**A terminal UI (TUI) for managing multiple Claude API configurations on Linux**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D14-green.svg)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/Platform-Linux-blue.svg)](https://github.com/realihang/cc-switch-linux)

</div>

![Switch view · Work / Primary · 账户与接口选择示例](docs/switch.svg)

---

<p align="center">
  <a href="#english">English</a> &nbsp;|&nbsp;
  <a href="#中文">中文</a> &nbsp;|&nbsp;
  <a href="#changelog">Changelog</a>
</p>

---

<a id="english"></a>

## English

### Switch accounts from the terminal

Keep several named API configurations for Claude Code on one Linux machine. Select an account, pick its API and optionally choose a model. The manager writes the selection locally and makes no API requests.

```mermaid
flowchart LR
    A["cchange<br/>Edit profiles"] --> B[("settings.txt<br/>Saved profiles")]
    B --> C["ccswitch<br/>Account → API → Model"]
    C --> D[("settings.json<br/>Active profile")]
    B --> E["ccshow<br/>Redacted preview"]
    classDef active fill:#d1fae5,color:#064e3b,stroke:#059669
    class D active
```

The cursor `❯` marks your selection. The check mark `✔` indicates the active profile in this example.

```text
=========== Claude API Manager [Mode: Switch] ===========
[↑/↓]Move [Enter] Select [Esc] Back/Cancel [Ctrl+C] Exit

    Accounts                            APIs
---------------------------------------------------------
❯ ✔ Work                            ✔ Primary
    Personal                          Backup
  ◆ Model List
  - Claude OFF
```

### Install on Linux

Use **Node.js 14+**, an interactive terminal and [Claude Code](https://claude.ai/code). No npm packages are required.

> **Before setup** · Back up `~/.claude/settings.json` privately. When `settings.txt` is missing, setup moves `ANTHROPIC_BASE_URL` and `ANTHROPIC_AUTH_TOKEN` out of the JSON file. If neither is set there, it checks the shell environment. It never combines credentials from different sources. Existing profile contents are preserved.

```bash
git clone https://github.com/realihang/cc-switch-linux.git
cd cc-switch-linux
node setup_check.js
cp claude_manager.js ~/.claude/
```

Run these aliases in Bash. To keep them for future sessions, add the three lines to `~/.bashrc`.

```bash
alias ccswitch="node ~/.claude/claude_manager.js switch"
alias cchange="node ~/.claude/claude_manager.js change"
alias ccshow="node ~/.claude/claude_manager.js show"
```

1. Run `cchange`. For an empty store, choose **New User → New API → + New URL**. Enter your endpoint and paste the token at the hidden prompt. Press `Ctrl+C` when finished.
2. Run `ccswitch`. Select the account and API. Single options are automatic. With no model list, your current model stays unchanged. **Model List** changes just the model. **Claude OFF** clears the two API fields.
3. Run `ccshow` to inspect **saved** profiles. By default, it shows only the URL origin and masks tokens. `ccshow --reveal` prints full credentials. Keep this output out of logs, chats and screenshots.

Shell variables can still override your choices. After migration, check the imported profile before removing conflicting exports from your shell configuration.

### Edit profiles and models

| Key | Action |
| --- | --- |
| `↑` / `↓` | Move the cursor or swap adjacent items during reordering |
| `Enter` / `Esc` | Select or go back. Either key saves a reorder |
| `F2` / `m` | Rename or toggle reordering in `cchange` |
| `Ctrl+C` | Exit |

See [settings.txt.example](settings.txt.example). The optional `@models` line introduces a comma-separated list of `display name:model ID` pairs. Each API uses a single `URL,token` line. Encode commas in URLs as `%2C`. Legacy JSON entries are also supported.

```text
@models
Fast:model-fast,Long:model-long

#Work
##Primary
https://api.example.org/v1,replace-with-your-token
##Backup
https://backup.example.org/v1,replace-with-a-different-token
```

Both files contain **plaintext** credentials. The manager writes regular files with owner-only permissions (`0600`) on Linux. Keep them private and out of version control. If the JSON file is malformed, fix or restore it before switching.

Run `npm test` in the repository to exercise setup, switching, redaction and error handling using temporary files and dummy profiles.

---

<a id="中文"></a>

## 中文

### 在终端切换 Claude Code 账户

在一台 Linux 电脑上保存多套 API 配置，切换时选中账户、接口和可选的模型即可。工具只读写本地文件，切换时不会向接口发送请求。

```mermaid
flowchart LR
    A["cchange<br/>管理账户"] --> B[("settings.txt<br/>保存的全部配置")]
    B --> C["ccswitch<br/>选择账户、接口和模型"]
    C --> D[("settings.json<br/>当前配置")]
    B --> E["ccshow<br/>脱敏预览"]
    classDef active fill:#d1fae5,color:#064e3b,stroke:#059669
    class D active
```

### 安装

准备好 Linux 交互终端、**Node.js 14 或更高版本**和 [Claude Code](https://claude.ai/code)。无须安装 npm 依赖。

> **安装前请备份** `~/.claude/settings.json` 并妥善保管。首次生成 `settings.txt` 时，脚本会把 JSON 中的 `ANTHROPIC_BASE_URL` 和 `ANTHROPIC_AUTH_TOKEN` 移到新文件中，保留其他字段。仅当两项都未配置时，才会读取当前终端的环境变量作为迁移来源。已有的 `settings.txt` 内容会保留。

```bash
git clone https://github.com/realihang/cc-switch-linux.git
cd cc-switch-linux
node setup_check.js
cp claude_manager.js ~/.claude/
```

在 Bash 中执行下面三行即可使用快捷命令。希望下次打开终端时仍然生效，可将这三行加入 `~/.bashrc`。

```bash
alias ccswitch="node ~/.claude/claude_manager.js switch"
alias cchange="node ~/.claude/claude_manager.js change"
alias ccshow="node ~/.claude/claude_manager.js show"
```

### 第一次切换

1. 运行 `cchange`。若列表为空，依次选择 **New User → New API → + New URL**，按提示填入账户名、接口名、地址和令牌。输入令牌时屏幕不会显示字符。保存后按 `Ctrl+C` 退出。
2. 运行 `ccswitch`，选择账户和接口。只有一个接口或模型时会自动选中。未配置模型列表时，已有模型保持不变。单独选择 **Model List** 可只切换模型，选择 **Claude OFF** 会清空上述两个 API 字段。
3. 运行 `ccshow` 查看已保存的配置。默认隐藏令牌，地址只显示协议、主机和端口。`ccshow --reveal` 会显示完整凭据，请勿把输出写入日志或分享截图。

如果切换后仍使用旧接口，请核对迁移结果，再检查当前终端和 Shell 启动文件中的同名环境变量。

| 按键 | 操作 |
| --- | --- |
| `↑` / `↓` | 移动光标，排序时交换相邻条目 |
| `Enter` / `Esc` | 确认或返回，排序时任一键均会保存 |
| `F2` / `m` | 在 `cchange` 中重命名或切换排序模式 |
| `Ctrl+C` | 退出 |

### 配置示例

参考 [settings.txt.example](settings.txt.example)。`@models` 段可省略，下一行按 `显示名:模型 ID` 填写，多项用英文逗号分隔。每个接口占一行 `地址,令牌`，地址中的逗号请写成 `%2C`。也可读取旧版 JSON 配置块。

```text
@models
快速:model-fast,长文本:model-long

#工作账户
##主接口
https://api.example.org/v1,替换为自己的令牌
##备用接口
https://backup.example.org/v1,替换为备用令牌
```

`settings.txt` 和 `settings.json` 都以**明文**保存凭据。工具在 Linux 写入普通文件时将权限设为仅当前用户可读写（`0600`）。请勿提交这两个文件。若 JSON 格式错误，先修复或恢复备份，再切换配置。

在仓库目录运行 `npm test`，用临时目录和模拟数据离线验证迁移、切换、脱敏及异常处理。

---

<a id="changelog"></a>

## Changelog

### Unreleased

- Redact tokens and show only the endpoint origin by default. Use `ccshow --reveal` for full output.
- Preserve unrelated settings and refuse to replace malformed JSON. Keep provider credentials together during migration.
- Handle an empty model list, auto-select a single model after API selection and protect entries during reordering.

### v2.0.0 — 2026-08-11

- **Plaintext storage** — removed AES-256-GCM encryption; `settings.txt` stored as plaintext
- **Model selection after API switch** — in Switch mode, API selection now redirects to Model List for user to choose model (no longer defaults to first model)
- **Auto-select** — in Switch mode, accounts with only 1 API auto-skip to model selection; single-model lists auto-complete
- **Reorder mode** — press `m` in Change mode to enter reorder mode; use `↑`/`↓` to swap items in User, API, and Model lists
- **URL in exit message** — Switch completion now prints the API endpoint URL
- **Removed `passwd` command** — no longer needed without encryption
- **`setup_check.js`** simplified to 3 steps (removed encryption section)
- **`settings.txt` format** simplified — API config now stored as `url,token` (JSON-block format still supported for backward compatibility)
- **`ccshow`** now reads from `settings.txt` directly

### v1.3.0 — 2026-03-29

- **Model List** — define a shared model list in `settings.txt`; select the active model directly from the TUI
- **AES-256-GCM encryption** — settings encrypted at rest; encrypted file is machine-bound
- **`ccshow`** — decrypt and display stored settings to stdout
- **`ccpasswd`** — manually encrypt `settings.txt` → `settings.enc` and remove plaintext
- **`setup_check.js`** — new `[4/4]` step: auto-encrypts `settings.txt` on first run

### v1.2.0 — 2026-03-28

- **setup_check.js** — First-run self-check script: detects legacy `ANTHROPIC_*` env vars and `settings.json` API credentials, migrates them into `settings.txt`, and clears conflicts automatically
- `claude_manager.js` no longer responsible for creating `settings.txt`
- `npm run setup` alias added to `package.json`

### v1.1.0 — 2026-03-28

- **F2 Rename** — Press `F2` in Change mode to rename accounts or API entries
- **CJK character width fix** — Proper visual alignment for Chinese/Japanese/Korean characters
- Dynamic help bar — Shows mode-specific keyboard shortcuts

### v1.0.0 — 2026-03-27

- Initial public release
- Interactive TUI for managing multiple Claude API configurations
- Switch mode (`ccswitch`) for instant API switching
- Change mode (`cchange`) for full CRUD on accounts and APIs
- Multi-account support with multiple API entries per account
- Keyboard navigation: `↑` / `↓` / `Enter` / `Esc` / `Ctrl+C`
- Human-readable `settings.txt` storage format
