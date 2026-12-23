// Checks rules.mjs against the sample scripts and shaders of examples.mjs: `node --test tools/rules.test.mjs`.
import { test } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { examples } from './examples.mjs';
import { checkScript, checkShader, languageOf, scriptHeader, shaderHeader } from './rules.mjs';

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
  // The word in prose is no call.
  deepStrictEqual(internet('-- Runs in Termux, or in termux when it is installed\nlog("hi")'), false);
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

test('a shader says what it works well over, as Kolahal reads it', () => {
  const suits = (line) => shaderHeader(`${line}\nuniform shader content;\n`).suits;
  deepStrictEqual(suits('// @suits dark good, Light FAIR, wallpaper poor'), { dark: 'good', light: 'fair', wallpaper: 'poor' });
  deepStrictEqual(suits('// @suits dark great, desk good, light good too, apps good'), { apps: 'good' });
  deepStrictEqual(suits('// @name None'), {});
});
