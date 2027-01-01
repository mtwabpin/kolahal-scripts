// Checks rules.mjs against the sample scripts and shaders of examples.mjs: `node --test tools/rules.test.mjs`.
import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { examples } from './examples.mjs';
import { EVENTS, EVENTS_NEW, EVENTS_NEW_USES, PACK_BYTES, USES, WEB_BYTES, WEB_FILE_BYTES, checkScript, checkShader, codeOnly, commentLang, languageOf, namesIn, packIssues, scriptHeader, shaderHeader } from './rules.mjs';

const said = (issues) => issues.map((x) => `${x.line}: ${x.text}`);

for (const ex of examples) {
  test(`${ex.name}: ${ex.about}`, () => {
    const result = ex.lang === 'agsl'
      ? checkShader({ name: ex.name, code: ex.code })
      : checkScript({ name: ex.name, code: ex.code, lang: ex.lang, api: ex.api });
    deepStrictEqual(said(result.kolahal), ex.kolahal, 'what Kolahal says');
    deepStrictEqual(said(result.library), ex.library, 'what the library asks for');
  });
}

test('the language comes from the file name, else from the text', () => {
  deepStrictEqual(languageOf('a.lua'), 'lua');
  deepStrictEqual(languageOf('a.js'), 'js');
  deepStrictEqual(languageOf('a.agsl'), 'agsl');
  for (const ex of examples) deepStrictEqual(languageOf(null, ex.code), ex.lang, ex.name);
});

test('a photo is optional unless the @image line ends with required, which is no part of the label', () => {
  const image = (line) => shaderHeader(`${line}\nuniform shader content;\nuniform shader photo;\nuniform float2 photoSize;\n`).image;
  deepStrictEqual(image('// @image photo Photo'), { name: 'photo', label: 'Photo', size: 'photoSize', required: false });
  deepStrictEqual(image('// @image photo Your photo required'), { name: 'photo', label: 'Your photo', size: 'photoSize', required: true });
  deepStrictEqual(image('// @image photo  REQUIRED '), { name: 'photo', label: 'Photo', size: 'photoSize', required: true });
  // Only the last word, and only the whole word: any other stays in the label, optional too.
  deepStrictEqual(image('// @image photo Required photo').label, 'Required photo');
  deepStrictEqual(image('// @image photo Photo notrequired').required, false);
  deepStrictEqual(image('// @image photo Photo optional'), { name: 'photo', label: 'Photo optional', size: 'photoSize', required: false });
  // A uniform named so is a name, not the word.
  deepStrictEqual(image('// @image required'), { name: 'required', label: 'Required', size: 'requiredSize', required: false });
  deepStrictEqual(image(''), null);
});

test('the internet comes from the @uses line alone, never from the code', () => {
  const read = (header, body = '') => scriptHeader(`-- @title T\n${header}\n${body}\n`);
  deepStrictEqual(read('-- @uses internet').uses, ['internet']);
  deepStrictEqual(read('-- @uses internet').internet, true);
  // What the code does changes nothing: a run without the line is stopped at its request.
  for (const body of ['http.get("https://example.com")', 'log(fmt.link("x", "http://example.com"))', 'load("return http")()', 'log("x", nil, { image = a })']) {
    const { internet, access, reach } = read('', body);
    deepStrictEqual([internet, access, reach], [false, [], []], body);
  }
  // A mention of the line in a comment or a string is no line.
  deepStrictEqual(read('-- It needs `@uses internet`', 'log("-- @uses internet")').internet, false);
});

test('commands and termux bring the internet along', () => {
  const uses = (line) => scriptHeader(`// @title T\n// @uses ${line}\n`).uses;
  deepStrictEqual(uses('commands'), ['internet', 'commands']);
  deepStrictEqual(uses('termux'), ['internet', 'termux']);
  deepStrictEqual(uses('Internet, TERMUX'), ['internet', 'termux']);
  deepStrictEqual(uses('clipboard'), ['clipboard']);
});

test('without an @connects line, a plugin with the internet reaches any address', () => {
  const reach = (header) => scriptHeader(`-- @title T\n${header}\n`).reach;
  deepStrictEqual(reach('-- @uses internet'), ['*']);
  deepStrictEqual(reach('-- @uses internet\n-- @connects api.example.com'), ['api.example.com']);
  deepStrictEqual(reach('-- @uses notes'), []);
});

test('a string or a comment that names the API is no call, as Kolahal 1.12.0 reads it', () => {
  const api = { names: ['backup.text', 'notes.list', 'log'], namespaces: ['backup', 'notes'] };
  const issues = (code, lang) => said(checkScript({ code, lang, api }).kolahal).filter((t) => /API|@uses/.test(t));
  const lua = [
    '-- @uses backup',
    'local f = "kolahal-backup.json" -- see backup.json',
    "local g = 'notes.txt'",
    'local h = [[ backup.later ]]',
    '--[==[ notes.missing ]==]',
    'log(f .. g .. h)',
    'local t = backup.txt()',
  ].join('\n');
  deepStrictEqual(issues(lua, 'lua'), ['7: backup.txt isn\'t in the API: backup.text?']);
  const js = [
    '// @uses backup',
    'const f = "kolahal-backup.json"; // backup.json',
    "const g = 'notes.txt'; /* notes.later */",
    'const h = `${f} backup.json ${notes.lst()} notes.txt`;',
    'log(f + g + h);',
  ].join('\n');
  deepStrictEqual(issues(js, 'js'), ['4: notes.lst isn\'t in the API: notes.list?']);
});

test('a sleep of more than 5 seconds is in milliseconds, by its number alone', () => {
  const issues = (code, lang) => said(checkScript({ code, lang, api: { names: [], namespaces: [] } }).kolahal).filter((t) => t.includes('sleep'));
  const text = 'sleep takes seconds, up to 5: sleep(0.3) waits 300 ms';
  deepStrictEqual(issues('-- @title T\nsleep(300)\nlog("x")\nsleep( 5.5 )\n', 'lua'), [`2: ${text}`, `4: ${text}`]);
  deepStrictEqual(issues('// @title T\nawait sleep(300);\nawait sleep(1_500);\nawait sleep(1e3);\n', 'js'), [`2: ${text}`, `3: ${text}`, `4: ${text}`]);
  // Up to 5, and what the code alone can't tell.
  for (const call of ['sleep(5)', 'sleep(0.3)', 'sleep(.3)', 'sleep(5.0)', 'sleep(wait)', 'sleep(300 / 1000)', 'sleep()', 'my.sleep(300)', 'my:sleep(300)', 'nosleep(300)']) {
    deepStrictEqual(issues(`-- @title T\n${call}\n`, 'lua'), [], call);
  }
  // No call: a comment, a string, a long string.
  deepStrictEqual(issues('-- @title T\n-- sleep(300)\nlog("sleep(300)", [[sleep(300)]])\n--[[ sleep(300) ]]\n', 'lua'), []);
  deepStrictEqual(issues('// @title T\n// sleep(300)\nlog("sleep(300)", `sleep(300)`);\n/* sleep(300) */\n', 'js'), []);
  // A sleep of the plugin's own.
  deepStrictEqual(issues('// @title T\nconst sleep = (ms) => wait(ms);\nawait sleep(300);\n', 'js'), []);
  deepStrictEqual(issues('-- @title T\nlocal function sleep(n) end\nsleep(300)\n', 'lua'), []);
});

test('a plugin\'s @shaders line and its shaders are the same', () => {
  const code = '-- @title Atoms\n-- @shaders shells, lattice\n';
  const issues = (...files) => said(packIssues(code, files.map(([name, bytes = 100]) => ({ name, bytes }))));
  deepStrictEqual(issues(['shells'], ['lattice']), []);
  deepStrictEqual(issues(['shells'], ['spectrum']), [
    '2: @shaders names lattice, and there is no shaders/lattice.agsl',
    '2: shaders/spectrum.agsl isn\'t on the plugin\'s @shaders line',
  ]);
  deepStrictEqual(issues(['shells', PACK_BYTES], ['lattice', 1]), [`2: The shaders are ${PACK_BYTES + 1} bytes together\nThe library takes at most ${PACK_BYTES}`]);
  // A plugin with neither has nothing to say.
  deepStrictEqual(packIssues('-- @title Atoms\n', []), []);
});

test('a plugin\'s @web line and its web files are the same', () => {
  const code = '-- @title Angles\n-- @web lesson.html, quiz.js\n';
  const issues = (...files) => said(packIssues(code, [], files.map(([name, bytes = 100]) => ({ name, bytes }))));
  deepStrictEqual(scriptHeader(code).web, ['lesson.html', 'quiz.js']);
  deepStrictEqual(issues(['lesson.html'], ['quiz.js']), []);
  deepStrictEqual(issues(['lesson.html'], ['photo.png']), [
    '2: @web names quiz.js, and there is no web/quiz.js',
    '2: web/photo.png isn\'t on the plugin\'s @web line',
  ]);
  deepStrictEqual(issues(['lesson.html', 0], ['quiz.js']), [`2: web/lesson.html is 0 bytes\nA file has 1 to ${WEB_FILE_BYTES}`]);
});

test('more or larger web files than before need @requires 1.28.0', () => {
  const header = (names, requires, lang = 'lua') => ['title T', 'desc D', 'author a', 'version 1.0', `requires ${requires}`, ...names.map((n) => `web ${n}`)]
    .map((l) => `${lang === 'lua' ? '--' : '//'} @${l}\n`).join('');
  const names = (count) => Array.from({ length: count }, (_, i) => `f${i + 1}.html`);
  // Their number, from the header alone. There is no most, and the names can be on several lines.
  const library = (count, requires, lang = 'lua') => said(checkScript({ name: 'atoms', code: header(names(count), requires, lang), lang }).library);
  deepStrictEqual(library(12, '1.15.0'), []);
  deepStrictEqual(library(13, '1.27.0'), ['5: It brings 13 web files, more than 12, so it needs `-- @requires 1.28.0` or newer']);
  deepStrictEqual(library(13, '1.27.0', 'js'), ['5: It brings 13 web files, more than 12, so it needs `// @requires 1.28.0` or newer']);
  deepStrictEqual(library(300, '1.28.0'), []);
  // Their sizes, from the files.
  const files = (requires, ...sizes) => said(packIssues(header(names(sizes.length), requires), [], sizes.map((bytes, i) => ({ name: `f${i + 1}.html`, bytes }))));
  const [KB, MB] = [1024, 1024 * 1024];
  deepStrictEqual(files('1.15.0', 64 * KB, 64 * KB, 64 * KB, 64 * KB), []);
  deepStrictEqual(files('1.27.0', 64 * KB + 1), ['5: web/f1.html is over 64 KB, so it needs `-- @requires 1.28.0` or newer']);
  deepStrictEqual(files('1.27.0', 64 * KB, 64 * KB, 64 * KB, 64 * KB, 1), ['5: The web files are over 256 KB together, so it needs `-- @requires 1.28.0` or newer']);
  deepStrictEqual(files('1.28.0', ...Array(16).fill(MB)), []);
  deepStrictEqual(files('1.28.0', ...Array(300).fill(4 * KB)), []);
  deepStrictEqual(files('1.28.0', MB + 1), [`6: web/f1.html is ${MB + 1} bytes\nA file has 1 to ${WEB_FILE_BYTES}`]);
  deepStrictEqual(files('1.28.0', ...Array(16).fill(MB), 1), [`6: The web files are ${WEB_BYTES + 1} bytes together\nThe library takes at most ${WEB_BYTES}`]);
  // Without a @requires line, it is said at the @web line.
  deepStrictEqual(said(packIssues('// @title T\n// @web a.js\n', [], [{ name: 'a.js', bytes: 70000 }])), ['2: web/a.js is over 64 KB, so it needs `// @requires 1.28.0` or newer']);
});

const LONG = 'x'.repeat(200) + '\n';
const main = (lang, body, header = 'forecast, icons', requires = '1.17.0') => ['title T', 'desc D', 'author a', 'version 1.0', `requires ${requires}`, `modules ${header}`]
  .map((l) => `${lang === 'lua' ? '--' : '//'} @${l}\n`).join('') + body;
const place = (issues) => issues.map((x) => `${x.file ? `${x.file}:` : ''}${x.line}: ${x.text}`);

test('a plugin\'s @modules line, its modules and its require calls are the same', () => {
  for (const lang of ['lua', 'js']) {
    const issues = (code, modules) => { const r = checkScript({ name: 'plug', lang, code, modules }); return [place(r.kolahal), place(r.library)]; };
    const both = 'log(require("forecast").a, require("icons").b)\n';
    const ends = lang === 'lua' ? 'return { a = 1 }\n' : 'exports.a = 1;\n';
    deepStrictEqual(issues(main(lang, both), { forecast: ends, icons: ends }), [[], []], lang);
    // A module may take in another, so that one is used.
    deepStrictEqual(issues(main(lang, 'log(require("forecast").a)\n'), { forecast: `${lang === 'lua' ? 'local' : 'const'} i = require('icons')\n`, icons: ends }), [[], []], lang);
    // Its files aren't known: nothing is said to be missing.
    deepStrictEqual(issues(main(lang, both), undefined), [[], []], lang);
    deepStrictEqual(issues(main(lang, both), { forecast: ends }), [[`6: @modules icons: its file icons.${lang} is missing`], []], lang);
    deepStrictEqual(issues(main(lang, 'log(require("forecast").a)\n'), { forecast: ends, icons: ends, other: ends }), [
      ['6: @modules icons isn\'t used: nothing requires it'], [`6: modules/other.${lang} isn't on the plugin's @modules line`],
    ], lang);
    deepStrictEqual(issues(main(lang, `${both}log(require("other"))\n`), { forecast: ends, icons: ends }), [['8: require: \'other\' isn\'t on the @modules line'], []], lang);
    // Without the line there are no modules.
    deepStrictEqual(issues(`${both}`, {})[0], [`1: require needs a \`${lang === 'lua' ? '--' : '//'} @modules\` line`], lang);
  }
});

test('an option that says what it takes needs Kolahal 1.18.0', () => {
  const library = (code) => place(checkScript({ name: 'plug', lang: 'lua', code }).library);
  const lua = (requires, option) => `-- @title T\n-- @desc D\n-- @author a\n-- @version 1.0\n-- @requires ${requires}\n-- @option goal ${option}\nlog(options.goal)\n`;
  deepStrictEqual(library(lua('1.17.0', '8 [number 0..20 glasses] What you aim for')), ['5: Its option goal says what it takes in brackets, so it needs `-- @requires 1.18.0` or newer']);
  deepStrictEqual(library(lua('1.18.0', '8 [number 0..20 glasses] What you aim for')), []);
  deepStrictEqual(library(lua('1.16.0', '8 What you aim for')), []);
});

test('a module needs Kolahal 1.17.0, and what fits a plugin', () => {
  const library = (code, modules) => place(checkScript({ name: 'plug', lang: 'lua', code, modules }).library);
  const both = 'log(require("forecast"), require("icons"))\n';
  deepStrictEqual(library(main('lua', both, 'forecast, icons', '1.16.0')), ['5: It has an @modules line, so it needs `-- @requires 1.17.0` or newer']);
  deepStrictEqual(library(main('lua', both).replace('-- @requires 1.17.0\n', '')), ['5: It has an @modules line, so it needs `-- @requires 1.17.0` or newer']);
  deepStrictEqual(library(main('lua', both, 'forecast, icons, forecast')), ['6: @modules names forecast twice']);
  const large = LONG.repeat(330);
  deepStrictEqual(library(main('lua', both), { forecast: large, icons: '' }), [`forecast:1: The file is ${large.length} bytes\nThe library takes at most 65536`]);
  const names = ['a', 'b', 'c', 'd', 'e'];
  deepStrictEqual(library(main('lua', '', names.join(', ')), Object.fromEntries(names.map((n) => [n, LONG.repeat(300)]))), [`6: The modules are ${LONG.length * 1500} bytes together\nA plugin can have at most ${PACK_BYTES}`]);
});

test('what a plugin may do comes from its main file, and what its modules do is read with it', () => {
  const code = main('lua', 'require("forecast")\n', 'forecast');
  const modules = { forecast: '-- @uses internet, notes\nhttp.get(u)\nnotify("a")\n' };
  const { kolahal, header } = checkScript({ name: 'plug', lang: 'lua', code, modules });
  deepStrictEqual(place(kolahal), [
    'forecast:1: @uses counts for nothing in a module: only the main file has a header',
    'forecast:2: http.get needs a `-- @uses internet` line',
  ]);
  deepStrictEqual([header.uses, header.access, header.modules], [[], ['notify'], ['forecast']]);
  // A file that the line doesn't name never runs, so it is not read.
  deepStrictEqual(scriptHeader(code, { other: modules.forecast }).access, []);
});

test('a name that isn\'t a module\'s never is one', () => {
  for (const bad of ['../up', 'a/b', 'https://example.com/a.lua', 'forecast.lua', '__proto__', '.', '-a', 'a'.repeat(41)]) {
    const code = main('lua', '', bad);
    deepStrictEqual(scriptHeader(code).modules, [], bad);
    deepStrictEqual(place(checkScript({ name: 'plug', lang: 'lua', code, modules: {} }).kolahal), [`6: @modules ${bad.toLowerCase()} isn't a module's name: small letters, digits and -, at most 40, without its ending`], bad);
  }
  // A word every object has is no file.
  deepStrictEqual(place(checkScript({ name: 'plug', lang: 'js', code: main('js', 'require("constructor")\n', 'constructor'), modules: {} }).kolahal), ['6: @modules constructor: its file constructor.js is missing']);
});

test('a shader that a plugin brings needs a name of its own, and the rest is the plugin\'s', () => {
  const code = (header) => `${header}uniform shader content;\nhalf4 main(float2 xy) { return content.eval(xy); }\n`;
  const library = (name, header) => said(checkShader({ name, code: code(header), pack: true }).library);
  // A name that comes with Kolahal is free here: the Shaders tab doesn't list it.
  deepStrictEqual(library('rain', '// @name Rain\n'), []);
  deepStrictEqual(library('rain', ''), ['1: No @name line\nA shader that a plugin brings needs @name']);
  deepStrictEqual(library('my_rain', '// @name Rain\n').length, 1);
  deepStrictEqual(library('rain', '// @name Rain\n// @image photo Photo\n').length, 1);
});

test('a shader says what it works well over, as Kolahal reads it', () => {
  const suits = (line) => shaderHeader(`${line}\nuniform shader content;\n`).suits;
  deepStrictEqual(suits('// @suits dark good, Light FAIR, wallpaper poor'), { dark: 'good', light: 'fair', wallpaper: 'poor' });
  deepStrictEqual(suits('// @suits dark great, desk good, light good too, apps good'), { apps: 'good' });
  deepStrictEqual(suits('// @name None'), {});
});

test('fmt.mono needs Kolahal 1.15.0', () => {
  const issues = (requires) => said(checkScript({
    name: 'gate', lang: 'lua', code: `-- @command\n-- @requires ${requires}\nlog(fmt.bold(fmt.mono("B24")))\n`,
  }).library).filter((x) => x.includes('fmt.mono'));
  deepStrictEqual(issues('1.15.0'), []);
  deepStrictEqual(issues('1.14.0').length, 1);
});

test('wallpaper.set\'s home needs Kolahal 1.15.0', () => {
  const issues = (call, requires = '1.13.0', lang = 'lua') => said(checkScript({
    name: 'gate', lang, code: `${lang === 'lua' ? '--' : '//'} @requires ${requires}\n${lang === 'lua' ? '--' : '//'} @uses wallpaper\n${call}\n`,
  }).library).filter((x) => x.includes('wallpaper.set'));
  const lua = 'wallpaper.set(lock.file, { home = home.file })';
  const comment = (mark) => `1: It calls wallpaper.set with home, so it needs \`${mark} @requires 1.15.0\` or newer`;
  deepStrictEqual(issues(lua), [comment('--')]);
  deepStrictEqual(issues(lua, '1.14.0'), [comment('--')]);
  deepStrictEqual(issues(lua, '1.15.0'), []);
  deepStrictEqual(issues('wallpaper.set(pick(a, b), { where = "both", home = b })').length, 1);
  for (const call of ['wallpaper.set(a.file, { where: "both", home: b.file });', 'wallpaper.set(a.file, { home });', 'wallpaper.set(a.file, { "home": b.file });']) {
    deepStrictEqual(issues(call, '1.13.0', 'js'), [comment('//')], call);
  }
  // Where the picture goes, a field of another table, and what only looks like the option.
  for (const call of ['wallpaper.set(home.file)', 'wallpaper.set(a.file, { where = "home" })', 'wallpaper.set(pick{ home = 1 }, { where = "lock" })',
    'log("wallpaper.set(a, { home = b })") -- wallpaper.set(a, { home = b })', 'wallpaper.set(a.file)\nlocal p = { home = 1 }']) {
    deepStrictEqual(issues(call), [], call);
  }
  deepStrictEqual(issues('wallpaper.set(a.file, { where: night ? "home" : "lock" });', '1.13.0', 'js'), []);
});

test('shader.picture\'s text needs Kolahal 1.26.0', () => {
  const issues = (call, requires = '1.25.0', lang = 'lua') => said(checkScript({
    name: 'gate', lang, code: `${lang === 'lua' ? '--' : '//'} @requires ${requires}\n${call}\n`,
  }).library).filter((x) => x.includes('a text'));
  const lua = 'local p = shader.picture{ shader = "pond", text = quote.text, tall = true }';
  const comment = (mark) => `1: It gives shader.picture a text, so it needs \`${mark} @requires 1.26.0\` or newer`;
  deepStrictEqual(issues(lua), [comment('--')]);
  deepStrictEqual(issues(lua, '1.26.0'), []);
  deepStrictEqual(issues('local p = shader.picture({\n  shader = "pond",\n  text = q\n})').length, 1);
  for (const call of ['const p = shader.picture({ shader: "pond", text: q });', 'const p = shader.picture({ shader, text });', 'const p = shader.picture({ "tall": true });']) {
    deepStrictEqual(issues(call, '1.25.0', 'js'), [comment('//')], call);
  }
  // Another table's field, a value that is a variable of that name, and a comment.
  for (const call of ['shader.picture{ shader = "pond", params = { text = 1 } }', 'shader.picture{ shader = "pond", value = text }',
    'local card = { kind = "text", text = "a" }\nshader.picture{ shader = "pond" }', '-- shader.picture{ text = 1 }']) {
    deepStrictEqual(issues(call), [], call);
  }
});

test('a page button\'s main needs Kolahal 1.24.0', () => {
  const issues = (field, requires = '1.24.0') => said(checkScript({
    name: 'gate', lang: 'lua',
    code: `-- @command\n-- @page x\n-- @requires ${requires}\nlocal p = { title = "a", buttons = { { label = "Go", args = "go", ${field} } } }\nif args[1] == "x" and not page.show(p) then page.log(p) end\n`,
  }).library).filter((x) => x.includes('main'));
  deepStrictEqual(issues('main = true'), []);
  deepStrictEqual(issues('main = true', '1.23.0').length, 1);
  deepStrictEqual(issues('main = false', '1.23.0'), []);
  deepStrictEqual(issues('icon = "main"', '1.23.0'), []);
});

test('a page\'s back needs Kolahal 1.28.0', () => {
  const issues = (field, requires = '1.28.0') => said(checkScript({
    name: 'gate', lang: 'lua',
    code: `-- @command\n-- @page x\n-- @requires ${requires}\nlocal p = { title = "a", ${field} }\nif args[1] == "x" and not page.show(p) then page.log(p) end\n`,
  }).library).filter((x) => x.includes('back'));
  deepStrictEqual(issues('back = { args = "list" }'), []);
  deepStrictEqual(issues('back = { args = "list" }', '1.27.0').length, 1);
  deepStrictEqual(issues('subtitle = "back = {"', '1.27.0'), []);
  deepStrictEqual(issues('icon = back', '1.27.0'), []);
});

test('a page\'s contents card needs Kolahal 1.28.0', () => {
  const issues = (cards, requires = '1.28.0', lang = 'lua') => said(checkScript({
    name: 'gate', lang,
    code: lang === 'lua'
      ? `-- @command\n-- @page x\n-- @requires ${requires}\nlocal p = { title = "a", cards = { ${cards} } }\nif args[1] == "x" and not page.show(p) then page.log(p) end\n`
      : `// @command\n// @page x\n// @requires ${requires}\nconst p = { title: "a", cards: [ ${cards} ] };\nif (args[0] === "x" && !page.show(p)) page.log(p);\n`,
  }).library).filter((x) => x.includes('contents card'));
  deepStrictEqual(issues('{ kind = "contents", sections = {} }'), []);
  deepStrictEqual(issues('{ kind: "contents", sections: [] }', '1.28.0', 'js'), []);
  deepStrictEqual(issues('{ kind = "contents", sections = {} }', '1.27.0').length, 1);
  deepStrictEqual(issues('{ kind: "contents", sections: [] }', '1.27.0', 'js').length, 1);
  // The word alone asks for nothing.
  deepStrictEqual(issues('{ kind = "text", text = "contents" }', '1.27.0'), []);
});

test('a page\'s pager is arrows or names, and needs Kolahal 1.15.0', () => {
  const issues = (field, requires = '1.15.0', lang = 'lua') => said(checkScript({
    name: 'gate', lang, code: lang === 'lua'
      ? `-- @command\n-- @page x\n-- @requires ${requires}\nlocal p = { title = "a", ${field} }\nif args[1] == "x" and not page.show(p) then page.log(p) end\n`
      : `// @command\n// @page x\n// @requires ${requires}\nconst p = { title: "a", ${field} };\nif (args[0] === "x" && !page.show(p)) page.log(p);\n`,
  }).library).filter((x) => x.includes('pager'));
  deepStrictEqual(issues('pager = "names"'), []);
  deepStrictEqual(issues('pager: "arrows"', '1.15.0', 'js'), []);
  deepStrictEqual(issues('pager = "names"', '1.14.0').length, 1);
  deepStrictEqual(issues('pager = "dots"').length, 1);
  deepStrictEqual(issues('pager: "dots"', '1.15.0', 'js').length, 1);
  deepStrictEqual(issues('} p.pager = "names" p.x = {', '1.14.0').length, 1);
  // Words in a string.
  deepStrictEqual(issues('text = "pager = dots"', '1.14.0'), []);
});

test('a shader widget needs Kolahal 1.15.0, by its @widget line alone too', () => {
  const said = (requires) => checkScript({ name: 'waves', fileName: 'waves.lua', code: [
    '-- @desc Waves that move', '-- @author Kolahal', '-- @version 1.0', '-- @widget shader 4x4', `-- @requires ${requires}`,
    'widget.show(card)',
  ].join('\n') }).library.filter((i) => JSON.stringify(i).includes('shader card')).length;
  deepStrictEqual([said('1.14.0'), said('1.15.0')], [1, 0]);
});

test('device.vpn needs Kolahal 1.15.0', () => {
  const issues = (requires) => said(checkScript({
    name: 'gate', lang: 'lua', code: `-- @command\n-- @requires ${requires}\n-- device.vpn()\nif device.vpn() then log("on") end\n`,
  }).library).filter((x) => x.includes('device.vpn'));
  deepStrictEqual(issues('1.15.0'), []);
  deepStrictEqual(issues('1.14.0').length, 1);
});

test('@on vpn is an event, and needs Kolahal 1.15.0', () => {
  const issues = (on, requires) => said(checkScript({
    name: 'gate', lang: 'lua', code: `-- @on ${on}\n-- @requires ${requires}\nlog(event.on and "on" or "off")\n`,
  }).library).filter((x) => x.includes('vpn'));
  deepStrictEqual(issues('vpn', '1.15.0'), []);
  deepStrictEqual(issues('wifi, vpn', '1.14.0').length, 1);
  deepStrictEqual(issues('wifi', '1.14.0'), []);
});

test('the events of Kolahal 1.17.0 need it, and todo and reminder need their @uses line', () => {
  const check = (header) => checkScript({ name: 'gate', lang: 'lua', code: `${header}\nlog(event.name)\n` });
  for (const event of EVENTS_NEW) {
    const uses = EVENTS_NEW_USES[event];
    const head = `-- @on unlock, ${event}${uses ? `\n-- @uses ${uses}` : ''}`;
    const old = (r) => said(check(`${head}\n-- @requires ${r}`).library).filter((x) => x.includes(`@on ${event}`));
    deepStrictEqual(old('1.17.0'), []);
    deepStrictEqual(old('1.16.0').length, 1);
    deepStrictEqual(said(check(head).kolahal), []);
  }
  deepStrictEqual(said(check('-- @on todo, reminder').kolahal), [
    '1: @on todo needs a `-- @uses todos` line', '1: @on reminder needs a `-- @uses reminders` line',
  ]);
  // The @uses item and the event have names of their own.
  deepStrictEqual(check('-- @on dnd').kolahal.length, 1);
  deepStrictEqual(EVENTS.filter((e) => USES.includes(e)), []);
});

// What Kolahal's own tests check too, case by case, is in its site/scripts/plugin-cases.json.
test('the names of a plugin are its code\'s, not its comments\' and strings\'', () => {
  const names = (code) => namesIn(code).trim().replace(/ +/g, ' ');
  deepStrictEqual(names('--\nlog("see http.get") -- http'), 'log( )');
  deepStrictEqual(names('--\nlog("http")'), 'log( "http" )');
  deepStrictEqual(names("//\nf('{\"url\": \"to the web\", \"at\": 1}')"), 'f( {url:{at: )');
  deepStrictEqual(names('//\nf(`one ${a.b} two`)'), 'f( a.b )');
  // Where it isn't sure, the rest is code.
  deepStrictEqual(names('//\n{ }\n/a/; // web'), '{ }\n/a/; // web');
  deepStrictEqual([commentLang('\n -- a'), commentLang('/* a */'), commentLang('log(1)')], ['lua', 'js', null]);
  const code = 'a = "x.y" -- c\nb = [[\nz]]\n';
  deepStrictEqual(codeOnly(code, 'lua'), 'a =' + ' '.repeat(11) + '\nb =' + ' '.repeat(3) + '\n' + ' '.repeat(3) + '\n');
});

test('a feature that a comment or a text names isn\'t used', () => {
  const issues = (code, lang) => said(checkScript({ name: 'gate', lang, code }).library).filter((x) => /@requires|needs a/.test(x));
  const lua = ['-- @requires 0.3.0', '-- @widget stat', 'log("footer = 1, kind = \'versus\', page.show") -- footer = 1, page.show()',
    '--[[ web.open(a) secrets.get("KEY") fmt.bold(a) options.city ]]', 'log("web.open(a), secrets.get(\'KEY\') and fmt.bold(a): options.city")'].join('\n');
  deepStrictEqual(issues(lua, 'lua'), []);
  deepStrictEqual(issues(lua.replaceAll('--[[', '/*').replaceAll(']]', '*/').replaceAll('-- ', '// '), 'js'), []);
  // The same in the code is one.
  deepStrictEqual(issues('-- @requires 0.3.0\n-- @widget stat\nwidget.show{ kind = "stat", ["footer"] = 1, footer = 2 }', 'lua').length, 1);
  deepStrictEqual(issues('-- @requires 0.4.0\nlocal k = secrets.get("MY KEY")', 'lua'), ['2: secrets.get("MY KEY") needs a `@secret MY KEY <site> <description>` line']);
});

test('data files and a setup need Kolahal 1.28.0', () => {
  const issues = (code, requires) => said(checkScript({ name: 'gate', lang: 'lua', code: `-- @requires ${requires}\n${code}` }).library).filter((x) => x.includes('@requires 1.28.0'));
  for (const [code, count] of [
    ['-- @data words.json', 1], ['-- @setup', 1], ['-- @data words.json\n-- @setup 2', 2],
    ['db.load("words.json", sql, f)', 1], ['log(db.read("words.json"))', 1], ['setup.step("Reading")', 1],
    ['log("setup.step(a)") -- db.load(a)', 0], ['local s = [[\n// @data electrons 8\n]]', 0],
  ]) {
    deepStrictEqual(issues(code, '1.27.0').length, count, code);
    deepStrictEqual(issues(code, '1.28.0'), [], code);
  }
});

test('only a data file named by a plain text is looked for on the @data line', () => {
  const issues = (call, lang) => said(checkScript({ name: 'gate', lang, code: `${lang === 'lua' ? '--' : '//'} @data words.json\n${call}` }).kolahal);
  const no = ["2: db.read: 'bird.json' isn't on the @data line"];
  for (const call of ['db.read(`${s.id}.json`);', 'db.read(name);', 'db.read("bird" + n);', 'db.read("words.json");']) deepStrictEqual(issues(call, 'js'), [], call);
  for (const call of ['db.read("bird" .. n)', 'db.read(n .. ".json")', 'db.read(name)', 'db.read "words.json"']) deepStrictEqual(issues(call, 'lua'), [], call);
  for (const call of ['db.read("bird.json");', 'db.read( `bird.json` );', "db.read('bird.json' );"]) deepStrictEqual(issues(call, 'js'), no, call);
  deepStrictEqual(issues('db.read "bird.json"', 'lua'), no);
});

test('what Kolahal reads of the data files and the setup', () => {
  const read = (code) => { const h = scriptHeader(code); return [h.data, h.setup]; };
  deepStrictEqual(read('-- @data words.json, Birds.jsonl words.csv\n-- @data words.json, a.json\n-- @setup'), [['words.json', 'birds.jsonl', 'a.json'], 1]);
  deepStrictEqual(read('// @setup 12'), [[], 12]);
  deepStrictEqual(read('// @setup later'), [[], 1]);
  deepStrictEqual(read('-- @title T'), [[], null]);
  deepStrictEqual(read('-- @title T\nlog(1)\n-- @setup\n-- @data a.json'), [[], null]);
  const many = Array.from({ length: 21 }, (_, i) => `a${i}.json`);
  deepStrictEqual(said(checkScript({ name: 'gate', lang: 'lua', code: `-- @data ${many.join(', ')}` }).kolahal), ['1: @data names 21 files: at most 20']);
});

test('the data files of a plugin are those on its @data line, and have limits', () => {
  const mb = 1024 * 1024;
  const issues = (names, files) => said(packIssues(`-- @data ${names}`, [], [], files.map(([name, bytes]) => ({ name, bytes }))));
  deepStrictEqual(issues('a.json, b.jsonl', [['a.json', 64 * mb], ['b.jsonl', 1]]), []);
  deepStrictEqual(issues('a.json', []), ['1: @data names a.json, and there is no data/a.json']);
  deepStrictEqual(issues('a.json', [['a.json', 1], ['b.json', 1]]), ["1: data/b.json isn't on the plugin's @data line"]);
  deepStrictEqual(issues('a.json', [['a.json', 0]]), ['1: data/a.json is empty']);
  deepStrictEqual(issues('a.json', [['a.json', 64 * mb + 1]]).length, 1);
  const five = ['a', 'b', 'c', 'd', 'e'].map((n) => `${n}.json`);
  deepStrictEqual(issues(five.join(', '), five.map((n) => [n, 52 * mb])).length, 1);
});

test('odd text is checked in a moment', () => {
  for (const unit of ['(/[', '\n', ' ', 'http.request(', 'http.request{save="', 'cards={', 'page.show ', 'kind="table" ', '{kind="table",', 'local ', '[=', "'\\\n", '`${',
    '{"a" ', '--[[', '/*', '"a":', '}/', 'options.a ', 'http.zz ', 'status :', 'shader.give("', 'files.zip({"', 'wallpaper.set(a, {', 'db.load("a"', 'setup.step ', 'db=1 db.load ', 'secrets.get("a")\n', '-- @uses\n', '1e', '{,', 'require ', 'require("a', 'sleep(1', 'sleep ']) {
    for (const lang of ['lua', 'js']) {
      const start = Date.now();
      for (const head of ['', lang === 'lua' ? '-- @widget chart\n' : '// @widget chart\n', lang === 'lua' ? '-- @modules a\n' : '// @modules a\n']) checkScript({ name: 'odd', lang, code: head + unit.repeat(64 * 1024 / unit.length), api: { names: ['http.get', 'http.post'], namespaces: ['http'] } });
      const took = Date.now() - start;
      if (took > 2500) throw new Error(`${JSON.stringify(unit)} in ${lang} took ${took} ms`);
    }
  }
});
