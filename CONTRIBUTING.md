# Sharing a script

1. Fork this repository.
2. Add your script as `scripts/<name>/<name>.lua` (or `.js`). The name is the command people type
   to run it: lowercase letters, digits, `-` and `_`, up to 40, and not the name of a Kolahal command.
3. Start it with these lines (`//` instead of `--` in JavaScript):

   ```lua
   -- @title Moon phase
   -- @desc Today's moon phase and how much of it is lit
   -- @author your GitHub name
   -- @version 1.0
   ```

   Then, as it needs them: `@command` and `@usage`, `@every` or `@at` and `@notify`, `@on`, `@uses`,
   `@secret`, `@option`, `@widget`, `@gives`, `@icon`, `@tags`, `@connects` and the service's lines
   ([below](#a-script-that-uses-the-internet)), and `@requires` with the oldest Kolahal it works with.
   [Describing a script](https://mtwabpin.github.io/kolahal/scripting/overview/#describing-a-script)
   explains each one. [scripts/moon](scripts/moon/moon.lua) is a small example.
4. Open a pull request against `main`. The check runs on it, and someone reads the code before it is
   merged. By opening one, you share your script under the [MIT license](LICENSE), like everything here.

A script that needs a Kolahal that isn't released yet (its `@requires` is newer than the newest
release) goes to the branch of that version, such as `0.5.17`: open the pull request against it.
It is published from there for that Kolahal, and reaches `main` when that Kolahal is released. A fix
for the scripts of an older Kolahal goes to its branch, and to `main` if `main` has the same script.
The [README](README.md#branches) says what each branch is.

To update a script, change it and raise its `@version`: Kolahal offers the update to everyone who
has it and hasn't edited their copy.

## A script that uses the internet

A script that fetches anything (with `http` or `rss`, or a picture from the web) lists every host it
reaches, and names the service it talks to:

```js
// @connects api.urbandictionary.com
// @service Urban Dictionary
// @terms https://urbandictionary.help/tos/
// @content people
```

- `@connects` (optional): every host its requests go to, separated by spaces. A host such as `api.example.com`;
  `*.example.com` for any subdomain of example.com (add `example.com` too if it reaches that); or `*`
  alone, for a script that fetches addresses you give it, such as a feed reader. No `https://`, path or
  port. Several `@connects` lines add up. A host a request is redirected to counts too: a picture from
  `github.com/<name>.png` comes from `avatars.githubusercontent.com`. A link you tap and `web.open`
  don't count: the browser opens those.
- `@service`: the service's name as people know it, such as `Urban Dictionary`. One line.
- `@terms`: the service's terms or privacy page, an `https://` address. One line.
- `@content`: what the service's answers are: `ai` (written by an AI), `people` (written by people on
  the web) or `data` (facts such as the weather or prices). Without the line, `data`.

Kolahal 0.5.36 shows these in a notice, About this service, before you turn the script on, and stops a
request to a host that `@connects` doesn't list. An older Kolahal ignores the lines, so they need no
`@requires`. Leave `@terms` out rather than guess an address.

The line is optional. A script without `@connects` may reach any site its Internet access allows, and
the check doesn't ask for it. Declaring it adds the hosts on the script's page, About this service,
and a block on every other host. A script that declares it is held to it.

## Sharing a shader

Add it as `shaders/<name>/<name>.agsl`, with the header lines that the
[README](README.md#shaders) shows, and open a pull request. Shaders need Kolahal 0.5.17: until it is
released, open it against the `0.5.17` branch. The name is one word: lowercase letters, digits, `-`
and `_`, up to 40. It can't be a word of the `shader` command (`ls`, `use`, `get`…), the name of
a shader that comes with Kolahal, or start with `template-`. The check asks for:

- One file per folder, named after the folder, of at most 64 KB, with no line longer than 300 characters.
- `@name`, `@description`, `@author`, `@version`, `@license` and `@requires` (0.5.17 or newer) lines.
  `@license` is MIT, like everything here.
- `uniform shader content;` and no other input, and only
  [uniforms that Kolahal sets](https://mtwabpin.github.io/kolahal/scripting/shaders/#uniforms), with their
  types, or a [parameter](https://mtwabpin.github.io/kolahal/scripting/shaders/#parameters)'s `uniform float`.
- `@param` lines that Kolahal can read, at most 8, none named after a uniform that Kolahal sets.
- `@animated` (or `@once`) for one that reads `time`.

It only warns about an `@fps`, `@settles` or `@still` line that Kolahal can't read, or an `@follow` that names no
value Kolahal has: Kolahal leaves such a line out, and the shader works without it.

It doesn't compile the shader: try it on a phone first (`shader check <name>`), on a dark and a light theme,
and say in the pull request which phone it ran on. A reviewer checks that text stays easy to read, that
nothing moves far from where it is tapped, and that it looks at a few pixels around each one, not hundreds.

## What the check looks for

You can run it yourself with `node tools/check.mjs` (and `luac` for Lua syntax), or paste the script into
the website's [Script check](https://mtwabpin.github.io/kolahal/tools/script-check/), which runs the same rules
in your browser. Each branch has its own, with the rules of its Kolahal version, in `tools/rules.mjs`;
`tools/examples.mjs` has sample scripts and what the check says of each (`node --test tools/rules.test.mjs`). `node tools/site.mjs --out <folder> --local` builds the
whole site, a folder for each version branch, as GitHub publishes it.

- One script per folder, named after the folder, and not a Kolahal command's name (Kolahal doesn't
  install such a script).
- Only `@` lines that Kolahal knows: a typo such as `@evrey` fails the check.
- `@connects` is optional, also for a script that uses the internet. When there, its hosts as
  [above](#a-script-that-uses-the-internet), one `@service` and one `@terms` (an `https://` address) at
  most, and `@content` `ai`, `people` or `data`.
- `@content ai` for a script that reaches an AI service's API: `api.anthropic.com`, `api.openai.com`,
  `generativelanguage.googleapis.com`, `openrouter.ai` and others. A script that reaches a service with
  no `@service` or `@terms` line gets a warning.
- `@title`, `@desc`, `@author` and `@version` lines.
- An `@uses` line for everything that needs one: `apps` for `apps.list()`, `clipboard` for
  `clipboard.get()` and `.set()`, `notifications` for `notifications.recent()` and
  `@on notification`, `commands` for `launcher.run()`, `dnd` for `device.dnd()` and `.setDnd()`,
  `work` for `device.work()` and `.setWork()`, `usage` for `usage.*`, `tty` for `tty.screen()`
  and `effects` for `shader.play()`, as
  [What a script may use](https://mtwabpin.github.io/kolahal/scripting/overview/#what-a-script-may-use) lists them.
- Known `@on` events, and `@every` / `@at` values Kolahal understands. `@on notification` may name
  apps by package, as in `@on notification com.example.chat`, and then needs `@requires 0.5.18` or newer.
- For an API key: `@secret NAME site description` naming the site it is sent to (not `*`), an
  `@secret` line for each name `secrets.get` reads, and `@requires 0.4.0` or newer.
- `@requires 0.4.1` or newer for a script that calls `fmt`, `md` or `logs`, and `@requires 0.4.4`
  or newer for one with `@uses dnd` or `@uses work`.
- `@requires 0.5.20` or newer for a script that calls `web.open()`.
- For a setting (a city, a feed's address, how many lines): `@option name default description`,
  an `@option` line for each name the code reads as `options.name`, and `@requires 0.4.7` or newer.
  [Options](https://mtwabpin.github.io/kolahal/scripting/overview/#options) explains them.
- For a full screen of its own (`@uses tty`): no `@every`, `@at`, `@on` or `@widget`, as it runs
  only when you start it.
- For values that shaders follow: a `@gives` line naming each value that `shader.give` gives, at most 8.
- `@requires 0.5.29` or newer for `@uses tty`, and `@requires 0.5.17` for `@uses effects` or `@gives`.
- A `@widget` line names a kind of widget and a size that Kolahal has, such as `@widget stat 2x1`.
  A size the kind isn't made for (`@widget sky 4x4`) is only a warning: Kolahal draws it all the same.
- `@requires 0.5.17` or newer for a `versus` or `sky` widget, a `progress` widget's `gauge`, `rings`
  or `stages`, and a `stat`'s `scene`. A `stat`'s `points` needs it too, though the check can't tell
  them from a chart's.
- `@requires 0.5.22` or newer for a `footer` on any widget, a `badge` on any but `buttons`, `toggles`
  and `versus` (which had one before), a `stat`'s `target`, a `progress` widget's `details` and a
  `versus` side's `detail`. The check looks for each in a script whose `@widget` line names a kind
  that takes it. A button's or toggle's `value` needs it too, though the check can't tell it from a
  stat's.
- `@requires 0.5.23` or newer for an `http.request` with a `timeout`: an older Kolahal stops a request
  after 30 seconds all the same. Kolahal's editor says this one too.
- `@requires 0.5.23` or newer for a `versus` side's `clock` or `lines`. The check looks for each in a
  script whose `@widget` line names `versus`. A side's own `score` needs it too, though the check
  can't tell it from the card's.
- `@requires 0.5.28` or newer for a `chart`'s `marks`, `goal` or `series`: an older Kolahal refuses
  them (for `series`, it says `points` is needed). The check looks for each in a script whose
  `@widget` line names `chart`.
- `@requires 0.5.28` or newer for a `list` row's `image` or the list's `avatars`: an older Kolahal
  refuses them. The check looks for each in a script whose `@widget` line names `list`.
- No syntax errors, at most 64 KB, and no line longer than 300 characters.

## What a reviewer looks for

- **It does what its description says**, and nothing else.
- **It says where it connects**: a script that has `@connects` lists every host it talks to, and it sends nothing
  about the phone or its owner anywhere the description doesn't mention.
- **It can be read**: no minified or obfuscated code, and no code fetched and run at runtime.
- **No secrets in it**: an API key or token is named with an `@secret` line and read with
  `secrets.get`; each person sets their own on the phone
  ([API keys and other secrets](https://mtwabpin.github.io/kolahal/scripting/overview/#api-keys-and-other-secrets)).
- **It asks for little**: `@uses` only what it needs, and timers no more often than they have to be.
