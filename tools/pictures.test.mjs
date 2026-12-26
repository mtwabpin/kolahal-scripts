// Checks the pictures of plugins: their rules (picture-rules.mjs), check.mjs, site.mjs, the zip, and pictures.mjs with a
// script in place of adb: `node --test tools/pictures.test.mjs`. No phone is needed, and none is used.
import { after, test } from 'node:test';
import { deepStrictEqual, match, ok, strictEqual, throws } from 'node:assert';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PICTURE_NAMES, checkPictures, sampleIssues, webpSize } from './picture-rules.mjs';
import { main } from './pictures.mjs';
import { readZip, writeZip } from './zip.mjs';

const TOOLS = dirname(fileURLToPath(import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'kolahal-pictures-'));
after(() => rmSync(root, { recursive: true, force: true }));
let folders = 0;
const newFolder = () => {
  const dir = join(root, String(++folders));
  mkdirSync(dir);
  return dir;
};
const put = (dir, files) => {
  for (const [name, bytes] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), bytes);
  }
};

// Three pictures of 33 x 70 pixels, as cwebp writes them.
const LOSSY = Buffer.from('UklGRqYAAABXRUJQVlA4IJoAAACQBgCdASohAEYAP83S4mo/sa2oqrmdm/A5iWgAz39ULb/ARbQzeix60thURysE++0I27RUuclLd4p5UqcoAP7ROCT1M2FysQUoJuLzC7ojTqhkyJUZ0WOkQGX9w/QFRvmUsTaFIObcdHNPNDl9WRXzWbqi8MJE03c96Ipoxb8T9UNpcHP2F+EbiqzPmp156fB3mF7sdX8rRAAA', 'base64');
const LOSSLESS = Buffer.from('UklGRmIAAABXRUJQVlA4TFUAAAAvIEARALmM6H/sIqL/AUVtIznBufyZ7PWS/RJk28Y2lGMM5YMSZJM26WwPCaLtMZaR3TjPI1IDS1wBa7E/67E9G2F3NsbmbIa92RxbsxXszNbwXwwBAA==', 'base64');
const EXTENDED = Buffer.from('UklGRuAAAABXRUJQVlA4WAoAAAAQAAAAIAAARQAAQUxQSB4AAAARD/C8/4iIQCZt04msyardGdF/gkmaajtGdVVcegBWUDggnAAAALAGAJ0BKiEARgA/zdLiab+xraiquZ2b8DmJaADOy1Qtv8BFtDN6LHrS2FRHKwT77QjbtFS5yUt3inlSqB4AAP7ROCOCQ/ePATQ5gS4OnXwo4+V2bsLQj3AD4XfxVjfM2iLKWJlKR4bcJRynIfDlo8UwnO7dbVEdmU4+l3eufCPSOSbkuDoQGgnRSIJSX1R0aiZ6yDEGb8RnAAAAAA==', 'base64');

/** The header of a lossless WebP of these sides, in a file of [length] bytes. */
function webp(width, height, length = 40) {
  const b = Buffer.alloc(length);
  b.write('RIFF', 0, 'latin1');
  b.writeUInt32LE(length - 8, 4);
  b.write('WEBPVP8L', 8, 'latin1');
  b.writeUInt32LE(length - 20, 16);
  b[20] = 0x2f;
  b.writeUInt32LE((width - 1) | ((height - 1) << 14), 21);
  return b;
}

// ---- the rules -------------------------------------------------------------------------------------

test('a WebP\'s width and height come from its header: lossy, lossless and extended', () => {
  for (const [kind, bytes] of Object.entries({ LOSSY, LOSSLESS, EXTENDED })) deepStrictEqual(webpSize(bytes), { width: 33, height: 70 }, kind);
  deepStrictEqual(webpSize(webp(1080, 2400)), { width: 1080, height: 2400 });
  deepStrictEqual(webpSize(webp(16384, 16384)), { width: 16384, height: 16384 });
  // Bytes from the middle of a larger buffer.
  deepStrictEqual(webpSize(new Uint8Array(Buffer.concat([Buffer.alloc(7), LOSSY])).subarray(7)), { width: 33, height: 70 });
});

test('what isn\'t a whole WebP has no size', () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000210000004608060000', 'hex');
  for (const bytes of [Buffer.alloc(0), Buffer.from('RIFF'), png]) strictEqual(webpSize(bytes), null);
  // Cut short anywhere.
  for (const whole of [LOSSY, LOSSLESS, EXTENDED]) {
    for (let i = 0; i < whole.length; i++) strictEqual(webpSize(whole.subarray(0, i)), null, `${i} bytes`);
  }
  const changed = (bytes, at, value) => { const b = Buffer.from(bytes); b[at] = value; return b; };
  strictEqual(webpSize(changed(LOSSY, 23, 0)), null, 'no start code');
  strictEqual(webpSize(changed(LOSSLESS, 20, 0)), null, 'no signature');
  // An extended header with no picture after it.
  const empty = Buffer.from(EXTENDED.subarray(0, 30));
  empty.writeUInt32LE(22, 4);
  strictEqual(webpSize(empty), null);
});

test('the names, in order, without gaps, and nothing else', () => {
  deepStrictEqual(PICTURE_NAMES, ['page-1.webp', 'page-2.webp', 'page-3.webp', 'widget-1.webp', 'widget-2.webp', 'widget-3.webp', 'command-1.webp', 'command-2.webp']);
  const all = Object.fromEntries([...PICTURE_NAMES].reverse().map((n) => [n, LOSSY]));
  deepStrictEqual(checkPictures({ ...all, 'sample.json': Buffer.from('{}') }), { problems: [], pictures: PICTURE_NAMES.map((name) => ({ name, width: 33, height: 70 })) });
  deepStrictEqual(checkPictures({}), { problems: [], pictures: [] });
  const said = (...names) => checkPictures(Object.fromEntries(names.map((n) => [n, LOSSY]))).problems;
  deepStrictEqual(said('page-1.webp', 'page-3.webp'), ['pictures/page-3.webp: there is no page-2.webp. Number the pictures of a page from 1, without gaps']);
  deepStrictEqual(said('widget-2.webp'), ['pictures/widget-2.webp: there is no widget-1.webp. Number the pictures of a widget from 1, without gaps']);
  deepStrictEqual(said('command-1.webp', 'command-2.webp', 'command-3.webp'), ['pictures/command-3.webp: a plugin has at most 2 pictures of a command. Name them command-1.webp to command-2.webp']);
  for (const name of ['page-0.webp', 'page-01.webp']) match(said(name)[0], /at most 3 pictures of a page/);
  for (const name of ['page-1.png', 'Page-1.webp', 'page.webp', '.DS_Store', '__proto__']) match(checkPictures(Object.fromEntries([[name, LOSSY]])).problems[0], /only sample\.json and pictures named/, name);
});

test('the limits of a picture, and of all together', () => {
  const said = (files) => checkPictures(files).problems;
  deepStrictEqual(said({ 'page-1.webp': webp(1080, 2400, 150 * 1024) }), []);
  deepStrictEqual(said({ 'page-1.webp': webp(1080, 2400, 150 * 1024 + 2) }), ['pictures/page-1.webp: it is 151 KB. Make it 150 KB or less']);
  deepStrictEqual(said({ 'page-1.webp': webp(1081, 2400) }), ['pictures/page-1.webp: it is 1081 x 2400 pixels. Make it 1080 x 2400 or smaller']);
  deepStrictEqual(said({ 'page-1.webp': webp(1080, 2401) }), ['pictures/page-1.webp: it is 1080 x 2401 pixels. Make it 1080 x 2400 or smaller']);
  const many = (n, size) => Object.fromEntries(PICTURE_NAMES.slice(0, n).map((name) => [name, webp(100, 100, size)]));
  deepStrictEqual(said(many(4, 150 * 1024)), []);
  deepStrictEqual(said(many(5, 130 * 1024)), ['pictures: they are 650 KB together. Make them 600 KB or less, or leave one out']);
  match(said({ 'page-1.webp': Buffer.from('GIF89a') })[0], /isn't a whole WebP picture/);
});

test('sample.json: its keys, each of its shape', () => {
  const said = (v) => sampleIssues(Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)));
  deepStrictEqual(said({
    options: { goal: '8', days: 3, on: true }, store: { a: 'text', b: { c: [1] } }, db: ['INSERT …'], commands: ['add Floss', ''], pages: ['', 'stats'],
    forms: [{ args: 'new', form: { name: 'Goa' } }], command: ['spent', 'spent week'], widgets: ['4x2', '2x2'],
  }), []);
  deepStrictEqual(said({}), []);
  deepStrictEqual(said({ command: 'spent week' }), []);
  match(said('{"a": }')[0], /^it isn't valid JSON\. Correct it: /);
  deepStrictEqual(sampleIssues(Buffer.from([0x7b, 0xff, 0x7d])), ['it isn\'t UTF-8 text. Save it as UTF-8']);
  for (const v of ['[]', 'null', '3']) match(said(v)[0], /^it has to be an object/);
  for (const key of ['taps', 'skip', 'constructor']) match(said({ [key]: 1 })[0], new RegExp(`^Kolahal knows no key "${key}"\\. Use options, store, db`));
  const wrong = {
    options: [[], { a: null }, { a: {} }, 'x'], store: [[], 'x'], db: ['INSERT', [1]], commands: ['add', {}, [null]], pages: ['', [1], ['', 'a', 'b', 'c']],
    forms: [{}, [{ args: 'new' }], [{ args: 'new', form: [] }], [{ args: 'new', form: {}, more: 1 }], [null]],
    command: ['', [], ['a', 'b', 'c'], 'a\nb', 1], widgets: ['4x2', [], ['3x3'], ['1x1', '2x2', '4x4']],
  };
  for (const [key, values] of Object.entries(wrong)) {
    for (const v of values) match(said({ [key]: v }).join('|'), new RegExp(`^"${key}" has to be [^|]+$`), `${key}: ${JSON.stringify(v)}`);
  }
});

// ---- check.mjs and site.mjs ------------------------------------------------------------------------

const PLUGIN = '// @title Tally\n// @desc Counts\n// @author someone\n// @version 1.0\nlog("1")\n';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** A repository with the tools of this one and the plugin tally with [pictures]. */
function repository(pictures) {
  const dir = newFolder();
  cpSync(TOOLS, join(dir, 'tools'), { recursive: true });
  put(dir, { 'scripts/tally/tally.js': PLUGIN, ...Object.fromEntries(Object.entries(pictures).map(([n, b]) => [`scripts/tally/pictures/${n}`, b])) });
  return dir;
}

/** Runs node with [args] in [cwd], while this process can go on. */
const node = (args, options) => new Promise((done) => {
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
  let out = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { out += d; });
  child.on('close', (code) => done({ code, out }));
});

test('check.mjs lists the pictures in their order, publishes them, and leaves sample.json out', async () => {
  const dir = repository({ 'command-1.webp': LOSSY, 'widget-1.webp': EXTENDED, 'page-1.webp': LOSSLESS, 'sample.json': '{"commands": ["1"]}' });
  const { code, out } = await node(['tools/check.mjs', '--out', '_site'], { cwd: dir });
  strictEqual(code, 0, out);
  const index = JSON.parse(readFileSync(join(dir, '_site/index.json')));
  strictEqual(index.format, 1);
  deepStrictEqual(index.scripts[0].pictures, [['page-1.webp', LOSSLESS], ['widget-1.webp', EXTENDED], ['command-1.webp', LOSSY]].map(([name, bytes]) =>
    ({ name, path: `scripts/tally/pictures/${name}`, size: bytes.length, sha256: sha256(bytes), width: 33, height: 70 })));
  deepStrictEqual(readdirSync(join(dir, '_site/scripts/tally/pictures')).sort(), ['command-1.webp', 'page-1.webp', 'widget-1.webp']);
  deepStrictEqual(readFileSync(join(dir, '_site/scripts/tally/pictures/page-1.webp')), LOSSLESS);
});

test('check.mjs: no key without pictures, and an error for a wrong folder', async () => {
  const alone = repository({ 'sample.json': '{}' });
  const good = await node(['tools/check.mjs', '--out', '_site'], { cwd: alone });
  strictEqual(good.code, 0, good.out);
  strictEqual('pictures' in JSON.parse(readFileSync(join(alone, '_site/index.json'))).scripts[0], false);
  const wrong = repository({ 'page-2.webp': LOSSY, 'more/page-1.webp': LOSSY, 'sample.json': '{"taps": 2}' });
  const bad = await node(['tools/check.mjs'], { cwd: wrong });
  strictEqual(bad.code, 1);
  match(bad.out, /::error file=scripts\/tally::tally: pictures\/page-2\.webp: there is no page-1\.webp/);
  match(bad.out, /tally: pictures\/more: no folder goes there\. Take it away/);
  match(bad.out, /tally: pictures\/sample\.json: Kolahal knows no key "taps"/);
  const file = repository({});
  writeFileSync(join(file, 'scripts/tally/pictures'), 'x');
  match((await node(['tools/check.mjs'], { cwd: file })).out, /pictures: it has to be a folder/);
});

test('site.mjs keeps the published pictures of a branch that fails its check, and no other path', async () => {
  const dir = repository({ 'page-1.webp': LOSSY });
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-q', '-m', 'one');
  const built = await node(['tools/check.mjs', '--out', '../live-site'], { cwd: dir });
  strictEqual(built.code, 0, built.out);
  const live = join(root, 'live-site');
  git('checkout', '-q', '-b', '1.19.0');
  put(dir, { 'scripts/tally/pictures/page-3.webp': LOSSY });
  git('add', '.');
  git('commit', '-q', '-m', 'a gap');
  git('checkout', '-q', 'main');
  const index = JSON.parse(readFileSync(join(live, 'index.json')));
  const server = createServer((req, res) => {
    const name = req.url.replace(/^\/1\.19\.0\//, '');
    if (name === 'index.json') res.end(JSON.stringify(index));
    else if (index.scripts[0].pictures.some((p) => p.path === name)) res.end(LOSSY);
    else if (name === 'scripts/tally/tally.js') res.end(PLUGIN);
    else { res.statusCode = 404; res.end(); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    const site = (out) => node(['tools/site.mjs', '--local', '--out', out, '--live', `http://127.0.0.1:${server.address().port}`], { cwd: dir, env: { ...process.env, GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' } });
    const kept = await site('_site');
    strictEqual(kept.code, 2, kept.out);
    deepStrictEqual(readFileSync(join(dir, '_site/1.19.0/scripts/tally/pictures/page-1.webp')), LOSSY);
    for (const path of ['scripts/tally/pictures/page-4.webp', 'scripts/tally/pictures/sample.json', 'scripts/tally/pictures/../../../page-1.webp']) {
      index.scripts[0].pictures[0].path = path;
      const out = `_site-${path.split('/').at(-1)}-${path.length}`;
      const left = await site(out);
      strictEqual(left.code, 2, left.out);
      strictEqual(existsSync(join(dir, out, '1.19.0')), false, path);
    }
  } finally {
    server.close();
  }
});

// ---- the zip ---------------------------------------------------------------------------------------

const TAKE = { names: PICTURE_NAMES, most: 150 * 1024 };

test('a zip comes back as it was written, packed or stored', () => {
  const text = Buffer.from('a'.repeat(5000));
  const files = [{ name: 'page-1.webp', bytes: LOSSY }, { name: 'page-2.webp', bytes: text }, { name: 'widget-1.webp', bytes: Buffer.alloc(0) }];
  const zip = writeZip(files);
  ok(zip.length < 1000, 'the text is packed');
  deepStrictEqual(readZip(zip, TAKE), Object.fromEntries(files.map((f) => [f.name, f.bytes])));
  deepStrictEqual(readZip(writeZip([]), TAKE), {});
  deepStrictEqual(writeZip(files), zip);
});

test('a hostile zip is refused', () => {
  const one = (name, bytes = LOSSY) => writeZip([{ name, bytes }]);
  for (const name of ['../page-1.webp', '/page-1.webp', '..\\page-1.webp', 'a/page-1.webp', 'page-1.webp/', 'page-4.webp', 'sample.json', '__proto__', 'page-1.webp\0.sh']) {
    throws(() => readZip(one(name), TAKE), /a file that doesn't belong there/, name);
  }
  throws(() => readZip(Buffer.concat([]), TAKE), /isn't a zip/);
  throws(() => readZip(Buffer.from('PK, but nothing more of one than that'), TAKE), /isn't a zip/);
  throws(() => readZip(writeZip([{ name: 'page-1.webp', bytes: LOSSY }, { name: 'page-1.webp', bytes: LOSSLESS }]), TAKE), /page-1\.webp twice/);
  // A small file that unpacks to 100 MB, with a size that says otherwise.
  const bomb = one('page-1.webp', Buffer.alloc(100 * 1024 * 1024));
  ok(bomb.length < 150 * 1024);
  bomb.writeUInt32LE(100, bomb.length - 22 - 57 + 24);
  throws(() => readZip(bomb, TAKE), /page-1\.webp is larger than 150 KB/);
  throws(() => readZip(writeZip([{ name: 'page-1.webp', bytes: webp(9, 9, 151 * 1024) }]), TAKE), /larger than 150 KB/);
  // Each byte changed, and the file cut anywhere: an error with words, or the right files.
  const zip = one('page-1.webp');
  for (let i = 0; i < zip.length; i++) {
    for (const broken of [Buffer.from(zip), zip.subarray(0, i)]) {
      if (broken.length > i) broken[i] ^= 0xff;
      try {
        const files = readZip(broken, TAKE);
        for (const bytes of Object.values(files)) deepStrictEqual(bytes, LOSSY);
      } catch (e) {
        if (e.name === 'AssertionError') throw e;
        match(e.message, /zip|packed|larger/, `byte ${i}`);
      }
    }
  }
});

// ---- pictures.mjs, with a script in place of adb ---------------------------------------------------

// It answers from phone.json beside it, and notes each command and what it was given.
const FAKE = `#!${process.execPath}
const fs = require('node:fs');
const { join } = require('node:path');
const at = (f) => join(__dirname, f);
const args = process.argv.slice(2);
fs.appendFileSync(at('commands.txt'), JSON.stringify(args) + '\\n');
const phone = JSON.parse(fs.readFileSync(at('phone.json'), 'utf8'));
if (args[0] === 'devices') { process.stdout.write('List of devices attached\\n' + phone.devices.join('\\n') + '\\n\\n'); process.exit(0); }
if (args[0] !== '-s') { console.error('no serial'); process.exit(1); }
const [kind, ...rest] = args.slice(2);
const words = rest.join(' ');
if (words.startsWith('pm list packages')) process.stdout.write(phone.apps.filter((a) => a.includes(rest[3])).map((a) => 'package:' + a + '\\n').join(''));
else if (words.startsWith('dumpsys package')) process.stdout.write('  versionCode=88 minSdk=28\\n  versionName=' + phone.version + '\\n');
else if (words.startsWith('am start')) { fs.writeFileSync(at('started'), ''); process.stdout.write(phone.start ?? 'Starting: Intent { cmp=x }\\nStatus: ok\\nComplete\\n'); }
else if (words.startsWith('-T content write')) {
  if (kind !== 'shell') process.exit(9);
  fs.writeFileSync(at('in.zip'), fs.readFileSync(0));
  process.stdout.write(phone.write ?? '');
} else if (words.includes('/status/')) {
  if (!fs.existsSync(at('started'))) process.stdout.write(phone.before ?? '{"state":"none"}');
  else {
    const n = fs.existsSync(at('n')) ? Number(fs.readFileSync(at('n'), 'utf8')) : 0;
    fs.writeFileSync(at('n'), String(n + 1));
    process.stdout.write(phone.status[Math.min(n, phone.status.length - 1)]);
  }
} else if (words.includes('/out/')) process.stdout.write(fs.readFileSync(at('out.zip')));
else process.exit(9);
`;

const APP = 'com.mtwabpin.kolahal';
const status = (state, said, pictures) => JSON.stringify({ state, said, pictures });
const LIMITS = { poll: 5, start: 1500, same: 100, asking: 1500, working: 1500, adb: 20_000 };

/** A phone, a plugin's folder called spent, and pictures.mjs run on them. */
async function tool({ phone = {}, out = writeZip([{ name: 'page-1.webp', bytes: LOSSY }, { name: 'widget-1.webp', bytes: EXTENDED }]), files = {}, args = [], plugins, env = {}, limits }) {
  const bin = newFolder();
  const folder = join(newFolder(), 'spent');
  put(folder, { 'spent.js': PLUGIN, ...files });
  put(bin, {
    adb: FAKE,
    'out.zip': out,
    'phone.json': JSON.stringify({ devices: ['one  device product:p model:Pixel_9 device:d'], apps: [APP, `${APP}.debug`], version: '1.19.0', status: [status('asking', ''), status('working', 'Drawing'), status('done', '')], ...phone }),
  });
  chmodSync(join(bin, 'adb'), 0o755);
  const said = [];
  const code = await main([...(plugins ?? [folder]), ...args], {
    // Nothing of this computer's: a real adb is never found.
    env: { PATH: bin, HOME: bin, ...env },
    limits: { ...LIMITS, ...limits },
    say: (line) => said.push(line),
    complain: (line) => said.push(line),
  });
  const commands = existsSync(join(bin, 'commands.txt')) ? readFileSync(join(bin, 'commands.txt'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const sent = existsSync(join(bin, 'in.zip')) ? readFileSync(join(bin, 'in.zip')) : null;
  return { code, said: said.join('\n'), folder, commands, sent, bin };
}

const pictures = (folder) => readdirSync(join(folder, 'pictures')).sort();
const onUnix = { skip: process.platform === 'win32' && 'the script in place of adb needs a shebang' };

test('pictures.mjs does the steps in order, and puts the pictures in place of the old ones', onUnix, async () => {
  const sample = '{"commands": ["250 lunch"]}';
  const r = await tool({ files: {
    'pictures/sample.json': sample, 'pictures/page-1.webp': LOSSLESS, 'pictures/page-2.webp': LOSSLESS,
    'shaders/rings.agsl': 'x', 'web/a.html': 'y', 'modules/b.js': 'z', 'web/.DS_Store': '', 'notes.txt': 'mine',
  } });
  strictEqual(r.code, 0, r.said);
  const uri = (p) => `content://${APP}.pictures/${p}`;
  const read = ['-s', 'one', 'exec-out', 'content', 'read', '--uri', uri('status/spent')];
  deepStrictEqual(r.commands, [
    ['devices', '-l'],
    ['-s', 'one', 'shell', 'pm', 'list', 'packages', APP],
    ['-s', 'one', 'shell', 'dumpsys', 'package', APP],
    read,
    ['-s', 'one', 'shell', '-T', 'content', 'write', '--uri', uri('in/spent.zip')],
    ['-s', 'one', 'shell', 'am', 'start', '-W', '-n', `${APP}/com.mtwabpin.kolahal.ui.pictures.PluginPicturesActivity`, '--es', 'plugin', 'spent', '--ez', 'sample', 'true'],
    read, read, read,
    ['-s', 'one', 'exec-out', 'content', 'read', '--uri', uri('out/spent.zip')],
  ]);
  const inside = { 'spent.js': PLUGIN, 'shaders/rings.agsl': 'x', 'web/a.html': 'y', 'modules/b.js': 'z', 'pictures/sample.json': sample };
  deepStrictEqual(Object.fromEntries(Object.entries(readZip(r.sent, { names: Object.keys(inside), most: 9999 })).map(([n, b]) => [n, b.toString()])), inside);
  deepStrictEqual(pictures(r.folder), ['page-1.webp', 'sample.json', 'widget-1.webp']);
  deepStrictEqual(readFileSync(join(r.folder, 'pictures/page-1.webp')), LOSSY);
  strictEqual(readFileSync(join(r.folder, 'pictures/sample.json'), 'utf8'), sample);
  match(r.said, /look at the phone.*Tap Make pictures there\nspent: Drawing\n/);
  match(r.said, /page-1\.webp {2}33 x 70, 1 KB\n {2}widget-1\.webp {2}33 x 70, 1 KB$/);
});

test('pictures.mjs prints what the phone says at the end, once', onUnix, async () => {
  const why = 'The command has no picture: spent week printed nothing';
  const r = await tool({ phone: { status: [status('working', 'Drawing'), status('done', why)] } });
  strictEqual(r.code, 0, r.said);
  strictEqual(r.said.split(`spent: ${why}`).length, 2, r.said);
});

test('pictures.mjs: --as-is sends nothing, and --yes, --app and --serial are passed on', onUnix, async () => {
  const r = await tool({ phone: { devices: ['one device', 'two device'] }, args: ['--as-is', '--yes', '--serial', 'two', '--app', `${APP}.debug`] });
  strictEqual(r.code, 0, r.said);
  strictEqual(r.sent, null);
  deepStrictEqual(r.commands.find((c) => c.includes('am')).slice(1), ['two', 'shell', 'am', 'start', '-W', '-n',
    `${APP}.debug/com.mtwabpin.kolahal.ui.pictures.PluginPicturesActivity`, '--es', 'plugin', 'spent', '--ez', 'yes', 'true']);
  const debug = await tool({ phone: { apps: [`${APP}.debug`] } });
  strictEqual(debug.code, 0, debug.said);
  ok(debug.commands.at(-1).at(-1).startsWith(`content://${APP}.debug.pictures/`));
});

test('pictures.mjs says what is missing, and ends with 3', onUnix, async () => {
  const cases = [
    [{ env: { PATH: '' } }, /adb isn't on this computer/],
    [{ phone: { devices: [] } }, /no phone is attached\. Turn on USB debugging/],
    [{ phone: { devices: ['one unauthorized usb:1'] } }, /doesn't allow this computer yet/],
    [{ phone: { devices: ['one offline'] } }, /one isn't ready \(offline\)/],
    [{ phone: { devices: ['one device model:A', 'two device model:B'] } }, /several phones are attached\. Name one with --serial:\n {2}one {2}A\n {2}two {2}B/],
    [{ args: ['--serial', 'three'] }, /no phone three is attached\. These are:\n {2}one/],
    [{ phone: { apps: [] } }, /Kolahal isn't on the phone/],
    [{ phone: { apps: [APP] }, args: ['--app', `${APP}.debug`] }, /kolahal\.debug isn't on the phone/],
    [{ phone: { version: '1.18.0' } }, /is Kolahal 1\.18\.0, and pictures need 1\.19\.0 or newer/],
    [{ phone: { write: 'Error while accessing provider:x\njava.lang.IllegalStateException: Could not find provider: x' } }, /can't make pictures\. Install Kolahal 1\.19\.0/],
  ];
  for (const [given, words] of cases) {
    const r = await tool(given);
    strictEqual(r.code, 3, r.said);
    match(r.said, words);
    strictEqual(existsSync(join(r.folder, 'pictures')), false);
  }
});

test('pictures.mjs finds adb in the Android SDK too', onUnix, async () => {
  const sdk = newFolder();
  put(sdk, { 'platform-tools/adb': FAKE, 'platform-tools/phone.json': JSON.stringify({ devices: [] }) });
  chmodSync(join(sdk, 'platform-tools/adb'), 0o755);
  match((await tool({ env: { PATH: '', ANDROID_HOME: sdk } })).said, /no phone is attached/);
});

test('pictures.mjs: a wrong command line ends with 2, before adb runs', onUnix, async () => {
  for (const given of [{ plugins: [] }, { args: ['--all'] }, { args: ['--serial'] }, { args: ['--app', 'a.b; reboot'] }]) {
    const r = await tool(given);
    strictEqual(r.code, 2);
    match(r.said, /usage: node tools\/pictures\.mjs/);
    deepStrictEqual(r.commands, []);
  }
});

test('pictures.mjs: a plugin that can\'t be sent never reaches the phone, and the next one goes on', onUnix, async () => {
  const good = join(newFolder(), 'week');
  put(good, { 'week.lua': 'x' });
  const bad = join(newFolder(), 'a; reboot');
  mkdirSync(bad);
  const r = await tool({ plugins: [bad, 'no-such-plugin', good] });
  strictEqual(r.code, 1);
  match(r.said, /"a; reboot" can't be a plugin's name/);
  match(r.said, /there is no folder .*no-such-plugin/);
  deepStrictEqual(pictures(good), ['page-1.webp', 'widget-1.webp']);
  strictEqual(r.commands.flat().some((w) => w.includes('reboot')), false);
  const cases = [
    [{ 'spent.lua': 'x' }, /needs one plugin file, spent\.lua or spent\.js, and has spent\.js, spent\.lua/],
    [{ 'pictures/sample.json': '{"taps": 1}' }, /pictures\/sample\.json: Kolahal knows no key "taps"/],
    [{ 'web/more/a.html': 'x' }, /isn't a file/],
  ];
  for (const [files, words] of cases) {
    const one = await tool({ files });
    strictEqual(one.code, 1);
    match(one.said, words);
    strictEqual(one.sent, null);
  }
});

test('pictures.mjs: a run that ends without pictures leaves the old ones', onUnix, async () => {
  const old = { 'pictures/page-1.webp': LOSSLESS };
  const taken = 'spent is on this phone with entries of its own.';
  const cases = [
    [{ phone: { status: [status('failed', `${taken}\u001b[2J`)] } }, /spent: spent is on this phone with entries of its own\. \[2J$|entries of its own/],
    // The same words as the last time: this run's too.
    [{ phone: { before: status('failed', taken), status: [status('failed', taken)] } }, /entries of its own/],
    [{ phone: { status: [status('asking', ''), status('cancelled', '')] } }, /cancelled on the phone/],
    [{ phone: { status: ['{"state":"none"}'] }, limits: { start: 50 } }, /the phone didn't start/],
    // The end of a run before this one is not this one's.
    [{ phone: { before: status('done', ''), status: [status('done', '')] }, limits: { start: 50 } }, /the phone didn't start/],
    [{ phone: { status: [status('asking', '')] }, limits: { asking: 50 } }, /nobody answered on the phone/],
    [{ phone: { status: [status('working', '')] }, limits: { working: 50 } }, /isn't done after a long time/],
    [{ phone: { status: ['nonsense'] } }, /the phone's answer can't be read: nonsense/],
    [{ phone: { status: [status('odd', '')] } }, /a state this tool doesn't know: odd/],
    [{ phone: { start: 'Error: java.lang.SecurityException: Permission Denial: starting Intent' } }, /doesn't let adb open the screen/],
    [{ out: 'Error while accessing provider' }, /couldn't send the pictures/],
    [{ out: '' }, /the phone sent no pictures/],
    [{ out: writeZip([]) }, /there was nothing to picture/],
    [{ out: writeZip([{ name: '../../page-1.webp', bytes: LOSSY }]) }, /doesn't belong there/],
    [{ out: writeZip([{ name: 'page-2.webp', bytes: LOSSY }]) }, /there is no page-1\.webp/],
    [{ out: writeZip([{ name: 'page-1.webp', bytes: Buffer.from('no picture') }]) }, /isn't a whole WebP picture/],
  ];
  for (const [given, words] of cases) {
    const r = await tool({ files: old, ...given });
    strictEqual(r.code, 1, r.said);
    match(r.said, words);
    strictEqual(r.said.includes('\u001b'), false);
    deepStrictEqual(pictures(r.folder), ['page-1.webp']);
    deepStrictEqual(readFileSync(join(r.folder, 'pictures/page-1.webp')), LOSSLESS);
  }
});

test('pictures.mjs as a command: its exit status', onUnix, async () => {
  const wrong = await node([join(TOOLS, 'pictures.mjs')], { cwd: root });
  deepStrictEqual([wrong.code, wrong.out.startsWith('usage: ')], [2, true]);
  const none = await node([join(TOOLS, 'pictures.mjs'), 'spent'], { cwd: root, env: { PATH: '', HOME: root } });
  strictEqual(none.code, 3, none.out);
});
