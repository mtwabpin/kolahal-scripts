// Checks rules.mjs against the sample scripts and shaders of examples.mjs: `node --test tools/rules.test.mjs`.
import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { examples } from './examples.mjs';
import { PACK_BYTES, checkScript, checkShader, codeOnly, commentLang, languageOf, namesIn, packIssues, scriptHeader, shaderHeader } from './rules.mjs';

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

test('a plugin that runs Termux commands asks for the internet, as one that runs Kolahal commands does', () => {
  const internet = (body) => scriptHeader(`-- @title T\n-- @uses termux\n${body}\n`).internet;
  deepStrictEqual(internet('local r = termux.run("curl -s example.com")'), true);
  deepStrictEqual(internet('const r = await termux?.run("ls");'), true);
  deepStrictEqual(internet('local t = termux\nt.run("ls")'), true);
  deepStrictEqual(internet('launcher.run("weather")'), true);
  // A name in a string, and a string that the code runs.
  deepStrictEqual(internet('local t = _G["termux"]'), true);
  deepStrictEqual(internet('load("return http")()'), true);
  // The word in prose is no call, in a comment or a string.
  deepStrictEqual(internet('-- does not use http.get'), false);
  deepStrictEqual(internet('print("phone off, launcher not running")'), false);
  deepStrictEqual(internet('-- Runs in Termux, or in termux when it is installed\nlog("hi")'), false);
});

test('a link of fmt.link asks for the internet, and the word link alone does not', () => {
  const read = (body) => scriptHeader(`-- @title T\n${body}\n`);
  for (const body of ['log(fmt.link("x", "http://example.com"))', 'log(fmt["link"]("x", a))', 'local l = fmt.link']) {
    deepStrictEqual([read(body).internet, read(body).requests], [true, false], body);
  }
  deepStrictEqual(scriptHeader('// @title T\nconst { bar, link: l } = fmt;').internet, true);
  for (const body of ['-- fmt.link', 'log("the fmt.link call")', 'local link = event.url', 'log(fmt.tag("link"))', 'log("x", nil, { actions = { { label = "Go", style = "link" } } })']) {
    deepStrictEqual(read(body).internet, false, body);
  }
  deepStrictEqual(scriptHeader('// @title T\nconst { bar } = fmt, { link } = item;').internet, false);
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
  deepStrictEqual(issues(['lesson.html', 70000], ['quiz.js']), ['2: web/lesson.html is 70000 bytes\nA file has 1 to 65536']);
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

test('odd text is checked in a moment', () => {
  for (const unit of ['(/[', '\n', ' ', 'http.request(', 'http.request{save="', 'cards={', 'page.show ', 'kind="table" ', '{kind="table",', 'local ', '[=', "'\\\n", '`${',
    '{"a" ', '--[[', '/*', '"a":', '}/', 'options.a ', 'http.zz ', 'status :', 'shader.give("', 'files.zip({"', 'secrets.get("a")\n', '-- @uses\n', '1e', '{,']) {
    for (const lang of ['lua', 'js']) {
      const start = Date.now();
      for (const head of ['', lang === 'lua' ? '-- @widget chart\n' : '// @widget chart\n']) checkScript({ name: 'odd', lang, code: head + unit.repeat(64 * 1024 / unit.length), api: { names: ['http.get', 'http.post'], namespaces: ['http'] } });
      const took = Date.now() - start;
      if (took > 2500) throw new Error(`${JSON.stringify(unit)} in ${lang} took ${took} ms`);
    }
  }
});
