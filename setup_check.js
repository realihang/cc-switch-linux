const fs     = require('fs');
const path   = require('path');
const os     = require('os');
const { readSettingsJson, writeSettingsJson } = require('./claude_manager');

const CLAUDE_DIR = path.join(os.homedir(), '.claude');
const JSON_PATH  = path.join(CLAUDE_DIR, 'settings.json');
const TXT_PATH   = path.join(CLAUDE_DIR, 'settings.txt');

const RESET  = '\x1b[0m';
const BOLD   = '\x1b[1m';
const GREEN  = '\x1b[32m';
const YELLOW = '\x1b[93m';
const RED    = '\x1b[31m';
const CYAN   = '\x1b[36m';
const DIM    = '\x1b[2m';

function ok(msg)   { console.log(`  ${GREEN}✔${RESET}  ${msg}`); }
function warn(msg) { console.log(`  ${YELLOW}⚠${RESET}  ${msg}`); }
function info(msg) { console.log(`  ${CYAN}ℹ${RESET}  ${msg}`); }
function err(msg)  { console.log(`  ${RED}✖${RESET}  ${msg}`); }
function sep()     { console.log(`${DIM}${'─'.repeat(60)}${RESET}`); }

function checkEnvVars() {
    const url   = process.env.ANTHROPIC_BASE_URL   || null;
    const token = process.env.ANTHROPIC_AUTH_TOKEN || null;
    return { url, token };
}

function createSettingsTxt(content) {
    fs.mkdirSync(CLAUDE_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(TXT_PATH, content, { flag: 'wx', mode: 0o600 });
}

function buildSettingsTxtEntry(url, token, source) {
    for (const value of [url, token]) {
        if (value !== null && (typeof value !== 'string' || /[\r\n]/.test(value))) {
            throw new Error('Migration requires single-line strings. Original config unchanged.');
        }
    }
    if (url?.includes(',')) {
        throw new Error('Encode commas in the URL as %2C before migration.');
    }
    return `#LegacyAccount\n##Imported from ${source}\n${url || ''},${token || ''}\n`;
}

function clearEnvFromSettings(data) {
    const cleaned = JSON.parse(JSON.stringify(data)); // deep clone
    if (cleaned.env) {
        delete cleaned.env.ANTHROPIC_BASE_URL;
        delete cleaned.env.ANTHROPIC_AUTH_TOKEN;
        if (Object.keys(cleaned.env).length === 0) delete cleaned.env;
    }
    return cleaned;
}

function main() {
    console.log();
    console.log(`${BOLD}╔══════════════════════════════════════════════════════════╗${RESET}`);
    console.log(`${BOLD}║        cc-switch-linux  —  First-Run Setup Check         ║${RESET}`);
    console.log(`${BOLD}╚══════════════════════════════════════════════════════════╝${RESET}`);
    console.log();

    // ── Section 1: Environment variables ─────────────────────────────────────
    console.log(`${BOLD}[1/3] Checking environment variables${RESET}`);
    sep();
    const envVars = checkEnvVars();
    let envHasConfig = false;

    if (envVars.url || envVars.token) {
        envHasConfig = true;
        warn(`ANTHROPIC_BASE_URL in environment: ${envVars.url ? '(present, hidden)' : '(empty)'}`);
        warn(`ANTHROPIC_AUTH_TOKEN is set in environment: ${envVars.token ? '(present, hidden)' : '(empty)'}`);
        warn('These shell-level variables can override settings.json and may conflict.');
        info('Tip: remove them from ~/.bashrc / ~/.zshrc / ~/.profile after migration.');
    } else {
        ok('No ANTHROPIC_* environment variables detected.');
    }
    console.log();

    console.log(`${BOLD}[2/3] Checking ~/.claude/settings.json${RESET}`);
    sep();
    const jsonData = readSettingsJson(JSON_PATH);
    const jsonExists = jsonData !== null;

    if (!jsonExists) {
        warn('settings.json not found. Claude Code may not be installed yet.');
        info(`Expected location: ${JSON_PATH}`);
    } else {
        ok(`settings.json found: ${JSON_PATH}`);
    }

    const jsonUrl   = jsonData?.env?.ANTHROPIC_BASE_URL   || null;
    const jsonToken = jsonData?.env?.ANTHROPIC_AUTH_TOKEN || null;
    const jsonHasConfig = !!(jsonUrl || jsonToken);

    if (jsonHasConfig) {
        warn(`settings.json contains an existing API config:`);
        info(`  ANTHROPIC_BASE_URL:   ${jsonUrl ? '(present, hidden)' : '(empty)'}`);
        info(`  ANTHROPIC_AUTH_TOKEN: ${jsonToken ? '(present, hidden)' : '(empty)'}`);
    } else if (jsonExists) {
        ok('settings.json has no conflicting API credentials.');
    }
    console.log();

    console.log(`${BOLD}[3/3] Preparing settings.txt${RESET}`);
    sep();

    const txtExists = fs.existsSync(TXT_PATH);

    if (txtExists) {
        if (!fs.lstatSync(TXT_PATH).isFile()) {
            throw new Error('Expected settings.txt to be a regular file.');
        }
        fs.chmodSync(TXT_PATH, 0o600);
        ok(`settings.txt already exists: ${TXT_PATH}`);
        info('Skipping creation — not overwriting existing file.');
        console.log();
    } else if (jsonHasConfig || envHasConfig) {
        // Never send one provider's token to another provider's URL.
        const legacyUrl   = jsonHasConfig ? jsonUrl : envVars.url;
        const legacyToken = jsonHasConfig ? jsonToken : envVars.token;
        const source      = jsonHasConfig ? 'settings.json' : 'environment variables';

        const txtContent = buildSettingsTxtEntry(legacyUrl, legacyToken, source);
        createSettingsTxt(txtContent);
        ok(`Legacy config extracted → settings.txt created: ${TXT_PATH}`);
        info(`  Source: ${source}`);
        info(`  Account: LegacyAccount / "Imported from ${source}"`);
        info(`  Format: plaintext (v2.0) — url,token per API line`);

        if (jsonHasConfig && jsonData) {
            const cleaned = clearEnvFromSettings(jsonData);
            writeSettingsJson(JSON_PATH, cleaned);
            ok('ANTHROPIC_BASE_URL and ANTHROPIC_AUTH_TOKEN removed from settings.json.');
            info('All other settings.json fields preserved.');
        }
        console.log();
    } else {
        createSettingsTxt('');
        ok(`No legacy config found. Empty settings.txt created: ${TXT_PATH}`);
        info('Use `cchange` to add your first API account.');
        console.log();
    }

    console.log(`${BOLD}Summary${RESET}`);
    sep();

    const txtExistsNow = fs.existsSync(TXT_PATH);
    const jsonExistsNow = fs.existsSync(JSON_PATH);

    console.log(`  settings.txt  : ${txtExistsNow  ? GREEN + 'ready' + RESET : YELLOW + 'pending' + RESET}  (${TXT_PATH})`);
    console.log(`  settings.json : ${jsonExistsNow ? GREEN + 'ready' + RESET : YELLOW + 'not found' + RESET}  (${JSON_PATH})`);

    if (envHasConfig) {
        console.log();
        warn('ACTION REQUIRED: ANTHROPIC_* env vars are still active in this shell.');
        info('Remove them from your shell profile to avoid conflicts with cc-switch-linux.');
    }

    console.log();
    console.log(`${GREEN}${BOLD}Setup check complete.${RESET}`);
    console.log(`${DIM}Next steps: copy claude_manager.js to ~/.claude/ and add aliases to ~/.bashrc${RESET}`);
    console.log(`${DIM}Storage: plaintext settings.txt (no encryption)${RESET}`);
    console.log();
}

try {
    main();
} catch (error) {
    err(error.message);
    process.exitCode = 1;
}
