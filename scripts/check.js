// Pre-release checks, run by CI before every build (node scripts/check.js). Exits 1 on the first group of problems.
// Guards the security rules set up in the IPC review: named bridge only, restricted files, sender check, CSP, sandbox.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const problems = [];
const bad = m => problems.push(m);

// 1. every shipped script parses
for (const f of ['main.js', 'preload.js', 'ears.js', 'voice.js', 'app/laylaps-voice.js', 'app/laylaps-extras.js', 'app/recipes.js', 'app/battles.js', 'app/recipes-data.js', 'src/shim.js']) {
  try { new vm.Script(rd(f), { filename: f }); } catch (e) { bad(`${f}: syntax error: ${e.message}`); }
}
const page = rd('app/index.html');
let n = 0;
for (const m of page.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g)) {
  n++;
  try { new vm.Script(m[1], { filename: 'app/index.html inline script ' + n }); } catch (e) { bad(`app/index.html inline script ${n}: ${e.message}`); }
}

// 2. preload bridge: named methods only, nothing generic, and every method the page uses exists
const pre = rd('preload.js'), main = rd('main.js');
if (/\binvoke\s*:/.test(pre)) bad('preload.js exposes a generic invoke');
const methods = new Set([...pre.matchAll(/(\w+):inv\('([\w-]+)'\)/g)].map(m => m[1])); methods.add('on');
const channels = [...pre.matchAll(/inv\('([\w-]+)'\)/g)].map(m => m[1]);
for (const f of ['app/index.html', 'app/laylaps-voice.js', 'app/laylaps-extras.js', 'src/shim.js']) {
  const s = rd(f);
  if (/(?:\bB|nmscBridge)\.invoke\(/.test(s)) bad(`${f}: still calls the generic bridge invoke()`);
  for (const m of s.matchAll(/(?:\bB|nmscBridge)\.([A-Za-z]+)\(/g)) if (!methods.has(m[1])) bad(`${f}: bridge method ${m[1]}() is not in preload.js`);
}
// popups.js registers its own channels through main.js's handle() (same sender check), passed in as ctx.handle
const popupsSrc = rd('popups.js');
const handlers = main + (/require\('\.\/popups'\)\(\{[^}]*\bhandle\b/.test(main) ? popupsSrc : '');
for (const c of channels) if (!new RegExp(`handle\\('${c}'`).test(handlers)) bad(`preload.js channel '${c}' has no handler in main.js or popups.js`);

// 3. main process rules
if ((main.match(/ipcMain\.handle\(/g) || []).length !== 1) bad('main.js: all handlers must go through handle() (sender check); found direct ipcMain.handle uses');
for (const [re, msg] of [[/contextIsolation:\s*true/, 'contextIsolation:true'], [/nodeIntegration:\s*false/, 'nodeIntegration:false'], [/sandbox:\s*true/, 'sandbox:true'], [/setPermissionRequestHandler/, 'a permission request handler'], [/setPermissionCheckHandler/, 'a permission check handler']])
  if (!re.test(main)) bad('main.js is missing ' + msg);
if (/handle\('fs'/.test(main)) bad("main.js still has the generic 'fs' handler");
if (/Access-Control-Allow-Origin':\s*'\*'/.test(main)) bad('voice server must not allow any origin');

// 4. page CSP
const csp = (page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1];
if (!csp) bad('app/index.html has no Content-Security-Policy');
else {
  if (!/default-src 'none'/.test(csp)) bad("CSP must start from default-src 'none'");
  if (/script-src[^;]*(\*|https:(?!\/))/.test(csp)) bad('CSP script-src is too wide');
  if (/object-src 'none'/.test(csp) === false) bad("CSP needs object-src 'none'");
}

// 5. packaging
const pkg = JSON.parse(rd('package.json'));
for (const f of ['main.js', 'preload.js', 'ears.js', 'voice.js']) if (!(pkg.build.files || []).includes(f)) bad(`package.json build.files is missing ${f}`);
for (const f of ['build/icon.png', 'build/tray.png', 'app/index.html', 'app/vendor/vosk.js', 'app/codex.js', 'app/recipes.js', 'app/battles.js', 'app/recipes-data.js', 'ears.js', 'app/whisper-tokens.txt', 'scripts/before-pack.js']) if (!fs.existsSync(path.join(root, f))) bad('missing file: ' + f);
for (const f of ['CLAUDE.md', 'HANDOVER.md']) if (fs.existsSync(path.join(root, f))) bad(f + ' must not be in the repo');
if (!/^\^?\d+\.\d+\.\d+$/.test(String(pkg.devDependencies && pkg.devDependencies.electron || '').replace(/^\^/, '^'))) { /* range is fine; lockfile pins it */ }

if (problems.length) { console.error('CHECK FAILED:\n - ' + problems.join('\n - ')); process.exit(1); }
console.log(`check ok: scripts parse (${n} inline), ${methods.size} bridge methods, ${channels.length} channels, CSP, sandbox, packaging`);
