'use strict';

const assert = require('assert').strict;
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-switch-test-'));
const dir = path.join(home, '.claude');
const json = path.join(dir, 'settings.json');
const txt = path.join(dir, 'settings.txt');
const env = { HOME: home, USERPROFILE: home, SystemRoot: process.env.SystemRoot };
const down = '\x1b[B';
const up = '\x1b[A';
const enter = '\r';

function run(args, { input = '', status = 0, vars = {} } = {}) {
    const result = spawnSync(process.execPath, args, {
        cwd: home, env: { ...env, ...vars }, input, encoding: 'utf8', timeout: 5000
    });
    if (result.error) throw result.error;
    assert.equal(result.status, status, result.stdout + result.stderr);
    return result.stdout + result.stderr;
}

function setup(options) {
    // Abort before loading setup if Node cannot isolate the home directory.
    return run(['-e', [
        "if (require('os').homedir() !== process.cwd()) throw Error('Unexpected home directory')",
        "require('./setup_check.js')"
    ].join(';')], options);
}

function cli(command, input = '', status = 0) {
    return run(['.claude/claude_manager.js', ...command.split(' ')], { input, status });
}

function assertPrivate(file) {
    if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600);
}

function readJson() {
    return JSON.parse(fs.readFileSync(json, 'utf8'));
}

try {
    for (const file of ['setup_check.js', 'claude_manager.js']) {
        fs.copyFileSync(path.join(root, file), path.join(home, file));
    }

    setup();
    assert.equal(fs.readFileSync(txt, 'utf8'), '');
    assertPrivate(txt);
    fs.copyFileSync(path.join(root, 'claude_manager.js'), path.join(dir, 'claude_manager.js'));
    console.log('ok - clean installation and private store');

    fs.unlinkSync(txt);
    const url = 'https://demo:password@example.org/v1?key=private-query';
    const token = 'dummy-token,with-comma';
    const config = { ANTHROPIC_BASE_URL: url, ANTHROPIC_AUTH_TOKEN: token };
    const preserved = { model: 'keep', env: { OTHER: 'untouched' } };
    fs.writeFileSync(json, JSON.stringify({ ...preserved, env: { ...config, ...preserved.env } }));
    const output = setup();
    assert(!output.includes(token) && !output.includes('private-query'));
    assert.deepEqual(readJson(), preserved);
    assertPrivate(json);
    const migrated = fs.readFileSync(txt, 'utf8');
    setup({ vars: { ANTHROPIC_AUTH_TOKEN: 'new-example' } });
    assert.equal(fs.readFileSync(txt, 'utf8'), migrated);
    console.log('ok - migration preserves unrelated fields and repeat setup preserves stored accounts');

    const masked = cli('show');
    for (const value of [token, 'private-query', 'password']) assert(!masked.includes(value));
    const entry = JSON.parse(masked).LegacyAccount['Imported from settings.json'];
    assert.equal(entry.ANTHROPIC_AUTH_TOKEN, '[redacted]');
    assert.equal(entry.ANTHROPIC_BASE_URL, 'https://example.org');
    assert.deepEqual(JSON.parse(cli('show --reveal')).LegacyAccount['Imported from settings.json'], config);
    console.log('ok - endpoint and token redaction, explicit export');

    const activated = cli('switch', enter);
    assert(!activated.includes(token) && !activated.includes('private-query'));
    assert.deepEqual(readJson(), { ...preserved, env: { ...preserved.env, ...config } });
    assertPrivate(json);
    console.log('ok - switching without a model list keeps the existing model');

    fs.unlinkSync(txt);
    fs.writeFileSync(json, JSON.stringify({ env: { ANTHROPIC_BASE_URL: 'https://example.org' } }));
    setup({ vars: { ANTHROPIC_AUTH_TOKEN: 'different-provider' } });
    assert(!fs.readFileSync(txt, 'utf8').includes('different-provider'));
    console.log('ok - migration keeps credentials from different sources separate');

    const account = '#Demo\n##Main\nhttps://example.org,one\n##Backup\nhttps://alt.example.org,two\n';
    const modelList = '@models\nFast:fast,Long:long\n\n';
    fs.writeFileSync(txt, '@models\n\n' + account);
    assert.deepEqual(Object.keys(JSON.parse(cli('show')).Demo), ['Main', 'Backup']);
    console.log('ok - empty model section preserves the first account');

    fs.writeFileSync(txt, modelList + account);
    cli('switch', enter + down + enter + down + enter);
    assert.deepEqual(readJson(), {
        model: 'long',
        env: { ANTHROPIC_BASE_URL: 'https://alt.example.org', ANTHROPIC_AUTH_TOKEN: 'two' }
    });
    cli('switch', down + enter + enter);
    assert.equal(readJson().model, 'fast');
    assert.equal(readJson().env.ANTHROPIC_AUTH_TOKEN, 'two');
    cli('switch', down + down + enter);
    assert.deepEqual(readJson(), {
        model: 'fast', env: { ANTHROPIC_BASE_URL: '', ANTHROPIC_AUTH_TOKEN: '' }
    });
    console.log('ok - multi-API and multi-model navigation, model-only switch and Claude OFF');

    fs.writeFileSync(txt, '@models\nFast:fast\n\n' + account);
    cli('switch', enter + enter);
    assert.equal(readJson().env.ANTHROPIC_AUTH_TOKEN, 'one');
    assert.equal(readJson().model, 'fast');
    console.log('ok - selecting from multiple APIs auto-applies the only model');

    fs.writeFileSync(txt, modelList + account);
    cli('change', enter + down + down + 'm' + up + enter);
    const reordered = fs.readFileSync(txt, 'utf8').trim().replace(/\n+/g, '\n');
    assert.equal(reordered, (modelList + account).trim().replace(/\n+/g, '\n'));
    cli('change', down + enter + down + down + 'm' + up + enter);
    assert.deepEqual(JSON.parse(cli('show'))._models, { Fast: 'fast', Long: 'long' });
    assertPrivate(txt);
    console.log('ok - reordering on New API and New Model keeps real entries intact');

    for (const bad of ['{"broken": "private-fragment"', 'null', '[]', '{"env":false}']) {
        fs.writeFileSync(json, bad);
        const failure = cli('switch', enter + enter + enter, 1);
        assert(!failure.includes('private-fragment'));
        setup({ status: 1 });
        assert.equal(fs.readFileSync(json, 'utf8'), bad);
    }
    console.log('ok - invalid settings.json is left untouched');

    fs.writeFileSync(txt, '#Legacy\n##Old\n' + JSON.stringify({ env: config }));
    assert.deepEqual(JSON.parse(cli('show --reveal')).Legacy.Old, config);
    fs.writeFileSync(txt, '#Legacy\n##Old\n{"env":"private-fragment"');
    assert(!cli('show', '', 1).includes('private-fragment'));
    console.log('ok - legacy JSON parsing and safe diagnostics');
} finally {
    if (fs.rmSync) fs.rmSync(home, { recursive: true, force: true });
    else fs.rmdirSync(home, { recursive: true });
}
