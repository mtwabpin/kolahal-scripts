# Sharing a plugin

1. Fork this repository.
2. Add your plugin as `scripts/<name>/<name>.lua` (or `.js`). The name is the command people type
   to run it: lowercase letters, digits, `-` and `_`, up to 40, and not the name of a Kolahal command.
3. Start it with these lines (`//` instead of `--` in JavaScript):

   ```lua
   -- @title Moon phase
   -- @desc Today's moon phase and how much of it is lit
   -- @author your GitHub name
   -- @version 1.0
   ```

   Then, as it needs them: `@command` and `@usage`, `@every` or `@at` and `@notify`, `@on`, `@uses`,
   `@secret`, `@option`, `@widget`, `@page`, `@shaders`, `@web`, `@modules`, `@data`, `@setup`, `@gives`, `@icon`, `@tags`, `@connects` and the service's lines
   ([below](#a-plugin-that-uses-the-internet)), and `@requires` with the oldest Kolahal it works with.
   [Describing a plugin](https://mtwabpin.github.io/kolahal/scripting/overview/#describing-a-plugin)
   explains each one. [scripts/moon](scripts/moon/moon.lua) is a small example.
4. Add [pictures](#pictures) of it, if you like: Kolahal makes them, and Get plugins shows them.
5. Open a pull request against `main`. The check runs on it, and someone reads the code before it is
   merged. By opening one, you share your plugin under the [MIT license](LICENSE), like everything here.

A plugin that needs a Kolahal that isn't released yet (its `@requires` is newer than the newest
release) goes to the branch of that version, such as `0.5.17`: open the pull request against it.
It is published from there for that Kolahal, and reaches `main` when that Kolahal is released. A fix
for the plugins of an older Kolahal goes to its branch, and to `main` if `main` has the same plugin.
The [README](README.md#branches) says what each branch is.

To update a plugin, change it and raise its `@version`. Phones that have it install the new one by themselves within a day.
Where a person edited their copy, it stays as it is. [A shader](#sharing-a-shader) is updated the same way.

No plugin or shader comes with the app, Kolahal's own included, so a change here is all an update takes. The exception is
the templates: the app has its own copies of the `template-…` plugins, under **Start from a template**, and Get plugins
leaves out those here. They stay here to read. A change to one is made in the app's repository too, and
reaches people with a new version of the app.

## A plugin that uses the internet

A plugin that goes online says so with `@uses internet`: for a request (`http`, `rss`), a picture from the
web, a link in what it shows and `web.open()`. Kolahal asks for it when the plugin is turned on, and stops a
request of a plugin without the line. `@uses commands` and `@uses termux` bring the internet along. A Kolahal
from before 1.16.0 ignores the word, so it needs no `@requires`.

A plugin that fetches anything also lists every host it reaches, and names the service it talks to:

```js
// @uses internet
// @connects api.urbandictionary.com
// @service Urban Dictionary
// @terms https://urbandictionary.help/tos/
// @content people
```

- `@connects`: every host its requests go to, separated by spaces. A host such as `api.example.com`;
  `*.example.com` for any subdomain of example.com (add `example.com` too if it reaches that); or `*`
  alone, for a plugin that fetches addresses you give it, such as a feed reader. No `https://`, path or
  port. Several `@connects` lines add up. A host a request is redirected to counts too: a picture from
  `github.com/<name>.png` comes from `avatars.githubusercontent.com`. A link you tap and `web.open`
  don't count: the browser opens those.
- `@service`: the service's name as people know it, such as `Urban Dictionary`. One line.
- `@terms`: the service's terms or privacy page, an `https://` address. One line.
- `@content`: what the service's answers are: `ai` (written by an AI), `people` (written by people on
  the web) or `data` (facts such as the weather or prices). Without the line, `data`.

Kolahal 0.5.36 shows these in a notice, About this service, before you turn the plugin on, and stops a
request to a host that `@connects` doesn't list. An older Kolahal ignores the lines, so they need no
`@requires`. Leave `@terms` out rather than guess an address.

Declaring `@connects` adds the hosts on the plugin's page, About this service, and a block on every other host.
A plugin that declares it is held to it.

## A plugin that brings shaders

A plugin can bring shaders for its own page and pictures. They are installed, updated and deleted with it, and
the Shaders tab doesn't list them.

1. Put each one beside the plugin, as `scripts/<name>/shaders/<shader>.agsl`: small letters, digits and `-`, up to 40.
   At most 8 files, 64 KB each and 256 KB together.
2. Name them all in the plugin's header, without `.agsl`, with the Kolahal they need:

   ```lua
   -- @shaders shells, lattice, spectrum
   -- @requires 1.15.0
   ```

3. Start each shader with a `// @name` line. It needs no author, version, license or `@requires` of its own: it has the
   plugin's. It can't have an `@image` line. The other rules are those of a [shared shader](#sharing-a-shader).
4. For numbers the plugin gives it, add `// @data electrons 8` and `uniform float electrons[8];`: at most 4 such lines,
   each with 1 to 64 numbers.

Raise the plugin's `@version` when only a shader changes, too, so that phones get the update.

## A plugin that brings web files

A plugin's page can have [web cards](https://mtwabpin.github.io/kolahal/scripting/api/#a-web-card-on-a-page): HTML, CSS and
JavaScript of its own, for a lesson, a diagram or a quiz. Its files are installed, updated and deleted with it.

1. Put them beside the plugin, as `scripts/<name>/web/<file>`: small letters, digits and `-`, up to 40, then `.html`, `.css`,
   `.js` or `.svg`. As many as you like, up to 1 MB each and 16 MB together, all UTF-8 text.
2. Name them all in the plugin's header, with the Kolahal they need. A line has at most 300 characters: many names go on
   several `@web` lines.

   ```lua
   -- @web lesson.html, lesson.css, quiz.js
   -- @requires 1.15.0
   ```

   More than 12 files, a file over 64 KB, or more than 256 KB together need `@requires 1.28.0`: an older Kolahal doesn't
   install such a plugin.

3. Show one with a card: `{ kind = "web", file = "lesson.html", data = { … }, alt = "What it shows" }`.
4. Nothing in them loads from the web: no library or font from another site. Write the code to be read, not minified.
5. Use the theme's colors (`var(--text)`, `var(--accent)`), so the page looks right in every theme.
6. A page whose code uses `kolahal.get`, `kolahal.set` or `kolahal.query` needs `@requires 1.28.0`. The check doesn't read web
   files for this, so mind it yourself.

Raise the plugin's `@version` when only a web file changes, too.

## A plugin with several code files

A long plugin can be split into modules: more files in the same language, which its main file takes in with
[`require`](https://mtwabpin.github.io/kolahal/scripting/overview/#several-code-files). They are installed, updated and deleted
with it.

1. Put them beside the plugin, as `scripts/<name>/modules/<module>.lua`, or `.js` for a JavaScript plugin: small letters, digits
   and `-`, up to 40. At most 8, 64 KB each and 256 KB together, all UTF-8 text.
2. Name them all in the main file's header, without the ending, with the Kolahal they need:

   ```lua
   -- @modules forecast, icons
   -- @requires 1.17.0
   ```

3. Keep the header in the main file. A header line in a module counts for nothing, and the check reports it.
4. Raise `@version` when only a module changes too.

## A plugin with data files

A plugin can bring a list that is too long for its code: words, birds, recipes. Kolahal downloads its data files when the plugin
is set up, and the plugin puts them in a database that it only reads after.
[Data files and setup](https://mtwabpin.github.io/kolahal/scripting/api/#data-files-and-setup) has a complete example.

1. Put them beside the plugin, as `scripts/<name>/data/<file>`: small letters, digits and `-`, up to 40, then `.json` (a list of
   objects, or an object) or `.jsonl` (one object on each line). At most 20 files, 64 MB each and 256 MB together. GitHub warns from 50 MB for a file on.
2. Name them all in the plugin's header, with the Kolahal they need:

   ```lua
   -- @data words.json, birds.jsonl
   -- @setup
   -- @requires 1.28.0
   ```

3. In the setup, `event.name` is `"setup"`: make the tables with `db.exec("CREATE TABLE data.words …")` and fill them with `db.load`.
4. Say in the README or in `@desc` where the data comes from, and only use data whose license allows it.
5. Keep the files small: leave out fields the plugin doesn't use. Each branch of this repository publishes its own copy.
6. When a data file changes, raise `@version`, and phones set the plugin up again. When only the setup's code changes, raise the number too: `@setup 2`.

## Pictures

Get plugins shows pictures of a plugin before it is installed: its pages first, then its widgets, then what its command
prints. They are optional, and Kolahal 1.19.0 or newer makes them, so all plugins' pictures look alike.
[Pictures of a plugin](https://mtwabpin.github.io/kolahal/scripting/pictures/) is the full guide.

- **On the phone**: **Make pictures** in Kolahal, for a plugin you have. They show the entries it has on your phone, so
  look at each one before you share it.
- **On a computer**: `node tools/pictures.mjs <name>`, with a phone or an emulator attached over adb. It sends the plugin to
  the phone, which asks before it makes the pictures, and puts them in the plugin's folder. The plugin and its data are
  taken off the phone at the end. `--as-is` pictures the plugin on the phone with your own entries instead.

The rules, which the check looks at:

- They are in `scripts/<name>/pictures/`: `page-1.webp` to `page-3.webp`, `widget-1.webp` to `widget-3.webp`,
  `command-1.webp` and `command-2.webp`. Each kind starts at 1, without gaps.
- WebP only, at most 1080 x 2400 pixels and 150 KB each, and 600 KB together.
- The only other file there is `sample.json`, which is optional and isn't published. It says how to fill the plugin for its
  pictures: `{"options": {"goal": "8"}, "commands": ["add Floss"], "widgets": ["4x2", "2x2"]}`. The guide lists its keys.
- Use made-up entries, with nothing about a real person.

A change of pictures alone needs no new `@version`.

## Sharing a shader

Add it as `shaders/<name>/<name>.agsl`, with the header lines that the
[README](README.md#shaders) shows, and open a pull request. Shaders need Kolahal 0.5.17: until it is
released, open it against the `0.5.17` branch. The name is one word: lowercase letters, digits, `-`
and `_`, up to 40. It can't be a word of the `shader` command (`ls`, `use`, `get`…), or start with
`template-`: those are the app's own, under **Start from a template**. The check asks for:

- One file per folder, named after the folder, of at most 64 KB, with no line longer than 300 characters.
- `@name`, `@description`, `@author`, `@version`, `@license` and `@requires` (0.5.17 or newer) lines.
  `@license` is MIT, like everything here.
- `uniform shader content;` and no other input but a [photo](https://mtwabpin.github.io/kolahal/scripting/shaders/#a-photo)'s:
  one `@image photo Photo` line, with `uniform shader photo;` and `uniform float2 photoSize;`, needs `@requires 1.4.0`
  or newer. The photo is optional, and without one the shader draws in the theme's colors; end the line with
  `required` for a shader that means little without one. And only
  [uniforms that Kolahal sets](https://mtwabpin.github.io/kolahal/scripting/shaders/#uniforms), with their
  types, or a [parameter](https://mtwabpin.github.io/kolahal/scripting/shaders/#parameters)'s `uniform float`.
- `@param` lines that Kolahal can read, at most 24 (more than 8 with `@requires 1.3.0` or newer: an older Kolahal
  refuses the shader), none named after a uniform that Kolahal sets.
- `@animated` (or `@once`) for one that reads `time`.

A moving shader is drawn 30 times a second, or as often as its `@fps` says, from 1 to 120. Write 10 or 20 for slow motion, and 60 only for
fast motion, such as rain, in a shader that is quick to draw: it uses twice the battery. Kolahal 1.16 and older draw one with more than 30 at 30.

To update a shader, change it and raise its `@version`: phones that have it install the new one within a day, unless the
person edited theirs. Keep the names of its parameters, as people's settings are stored under them.

It only warns about an `@fps`, `@settles`, `@still` or `@image` line that Kolahal can't read (or a second `@image`), or an `@follow` that names no
value Kolahal has: Kolahal leaves such a line out, and the shader works without it.

It doesn't compile the shader: try it on a phone first (`shader check <name>`), on a dark and a light theme,
and say in the pull request which phone it ran on. A reviewer checks that text stays easy to read, that
nothing moves far from where it is tapped, and that it looks at a few pixels around each one, not hundreds.

## What the check looks for

You can run it yourself with `node tools/check.mjs` (and `luac` for Lua syntax), or paste the plugin into
the website's [Plugin check](https://mtwabpin.github.io/kolahal/tools/script-check/), which runs the same rules
in your browser. Each branch has its own, with the rules of its Kolahal version, in `tools/rules.mjs`;
`tools/examples.mjs` has sample plugins and what the check says of each (`node --test tools/rules.test.mjs`). `node --test tools/pictures.test.mjs` tests the tools for pictures. `node tools/site.mjs --out <folder> --local` builds the
whole site, a folder for each version branch, as GitHub publishes it.

- One plugin per folder, named after the folder, and not a Kolahal command's name (Kolahal doesn't
  install such a plugin).
- Only `@` lines that Kolahal knows: a typo such as `@evrey` fails the check.
- `@icon` with a name in the shape of an icon's: lower-case letters, digits and `_`, perhaps with
  `.fill`, such as `@icon partly_cloudy_day`. Whether Kolahal has the icon isn't checked: its
  editor points out a name it doesn't know.
- `@connects`: for a plugin that uses the internet, its hosts as
  [above](#a-plugin-that-uses-the-internet), one `@service` and one `@terms` (an `https://` address) at
  most, and `@content` `ai`, `people` or `data`.
- `@content ai` for a plugin that reaches an AI service's API: `api.anthropic.com`, `api.openai.com`,
  `generativelanguage.googleapis.com`, `openrouter.ai` and others. A plugin that reaches a service with
  no `@service` or `@terms` line gets a warning.
- `@title`, `@desc`, `@author` and `@version` lines.
- An `@uses` line for everything that needs one: `internet` as [above](#a-plugin-that-uses-the-internet),
  `apps` for `apps.list()`, `clipboard` for
  `clipboard.get()` and `.set()`, `notifications` for `notifications.recent()` and
  `@on notification`, `todos` for `todos.list()`, `todos.setDone()` and `@on todo`, `reminders` for `reminders.list()` and
  `@on reminder`, `commands` for `launcher.run()`, `dnd` for `device.dnd()` and `.setDnd()`,
  `work` for `device.work()` and `.setWork()`, `usage` for `usage.*`, `tty` for `tty.screen()`,
  `effects` for `shader.play()`, `termux` for `termux.run()`, `backup` for `backup.text()`, `.zip()` and `.files()`,
  `schedule` for `schedule.*`, `files` for `files.*` (but `files.zip()`, see below) and `wallpaper` for `wallpaper.set()`, as
  [What a plugin may use](https://mtwabpin.github.io/kolahal/scripting/overview/#what-a-plugin-may-use) lists them.
- Known `@on` events, and `@every` / `@at` values Kolahal understands. `@on notification` may name
  apps by package, as in `@on notification com.example.chat`, and then needs `@requires 0.5.18` or newer.
- For an API key: `@secret NAME site description` naming the site it is sent to (or `*` alone, for a
  password to a server that each person names in an option, such as a WebDAV folder's), an `@secret`
  line for each name `secrets.get` reads, and `@requires 0.4.0` or newer.
- `@requires 0.4.1` or newer for a plugin that calls `fmt`, `md` or `logs`, and `@requires 0.4.4`
  or newer for one with `@uses dnd` or `@uses work`.
- `@requires 0.5.20` or newer for a plugin that calls `web.open()`.
- For a setting (a city, a feed's address, how many lines): `@option name default description`,
  an `@option` line for each name the code reads as `options.name`, and `@requires 0.4.7` or newer.
  `[number 0..20 kg]`, `[date today..]`, `[time]` or `[app]` before the description makes it a number, a day, a time or an
  app from Kolahal 1.18.0. An older one shows the brackets in the description of a text option, so the code checks the value.
  [Options](https://mtwabpin.github.io/kolahal/scripting/overview/#options) explains them.
- Times in seconds, as everywhere in the plugin API from Kolahal 1.25.0. A `sleep` call with a number over 5
  is an error: `sleep(0.3)` waits 300 ms. Kolahal's editor says this one too.
- For a full screen of its own (`@uses tty`): no `@every`, `@at`, `@on` or `@widget`, as it runs
  only when you start it.
- For values that shaders follow: a `@gives` line naming each value that `shader.give` gives, at most 8.
- For a page of its own: an `@page` line in a plugin that calls `page.show()`, as `gui <name>` opens
  the page only with one, and a `page.show()` call in a plugin with an `@page` line. The code reads
  the line's first word as a string, such as `"month"` for `@page month`; else it gets a warning.
- `@requires 0.5.29` or newer for `@uses tty`, and `@requires 0.5.17` for `@uses effects` or `@gives`.
- A `@widget` line names a kind of widget and a size that Kolahal has, such as `@widget stat 2x1`.
  A size the kind isn't made for (`@widget sky 4x4`) is only a warning: Kolahal draws it all the same.
- `@requires 0.5.17` or newer for a `versus` or `sky` widget, a `progress` widget's `gauge`, `rings`
  or `stages`, and a `stat`'s `scene`. A `stat`'s `points` needs it too, though the check can't tell
  them from a chart's.
- `@requires 0.5.22` or newer for a `footer` on any widget, a `badge` on any but `buttons`, `toggles`
  and `versus` (which had one before), a `stat`'s `target`, a `progress` widget's `details` and a
  `versus` side's `detail`. The check looks for each in a plugin whose `@widget` line names a kind
  that takes it. A button's or toggle's `value` needs it too, though the check can't tell it from a
  stat's.
- `@requires 0.5.23` or newer for an `http.request` with a `timeout`: an older Kolahal stops a request
  after 30 seconds all the same. Kolahal's editor says this one too.
- `@requires 1.12.0` or newer for a `tiles`, `columns`, `table`, `code`, `terminal`, `choice`, `counter`,
  `share`, `trip` or `deck` widget, a `countdown`'s `since`, and a table's `mark` or `strong`. A `table` on a
  plugin's page without them needs only 0.5.38. The check finds a `choice` card only on the `@widget`
  line, as a form's field has the same name.
- `@requires 1.12.0` or newer for an `http.request` with `auth`: an older Kolahal sends the request
  without it.
- `@uses files` too for an `http.request` whose `save` or `file` is a name, and for a `wallpaper.set()` with a
  name: those are in the plugin's folder. So are the names given to `files.zip()`, `db.export()` and `http.base64()`,
  and a zip's entries that are names. `save = true`, `files.zip(true, …)`, `db.export(true)` and an answer's own
  `file` don't need it. The check finds a name written in the call, not one in a variable.
- `@requires 1.13.0` or newer for an `http.request` with `save` or `file`: an older Kolahal leaves them out.
- `@requires 1.13.0` or newer for a plugin that calls `db.*`, `backup.zip()`, `backup.files()`, `files.zip()` or
  `http.base64()`. `db` needs no `@uses` line: the database is the plugin's own, as its `store` is.
- `@requires 1.15.0` or newer for an `@shaders` or `@web` line, `shader.redraw()`, `shader.picture()`, `fmt.mono()`, `device.vpn()`, `@on vpn`, a page's `pager` and a card of kind
  `shader` or `web`. A `pager` is `"arrows"` or `"names"`.
- An `@shaders` line that names each file in the plugin's `shaders` folder, and an `@web` line that names each in its `web`
  folder, and no other.
- `@requires 1.26.0` or newer for a `shader.picture()` with a `text` or `tall`: an older Kolahal stops at it.
- `@requires 1.28.0` or newer for a page's card of kind `contents`: an older Kolahal refuses the page.
- `@requires 1.17.0` or newer for a plugin on one of the events `battery`, `screen-off`, `do-not-disturb`, `ringer`,
  `power-saver`, `airplane`, `theme`, `alarm`, `todo` and `reminder`.
- `@requires 1.17.0` or newer for an `@modules` line, which names each file in the plugin's `modules` folder and no other.
  Each is taken in with `require` somewhere, and has no header lines.
- `@requires 1.28.0` or newer for an `@data` or `@setup` line, `db.load()`, `db.read()` and `setup.step()`. The `@data` line names each
  file in the plugin's `data` folder and no other. The check reads each file: it has to be JSON.
- `@requires 1.9.0` or newer for `@uses termux`, `@requires 1.12.0` for `@uses backup` and `@uses schedule`,
  and `@requires 1.13.0` for `@uses files` and `@uses wallpaper` (`1.15.0` for the `home` of `wallpaper.set()`).
- `@requires 0.5.23` or newer for a `versus` side's `clock` or `lines`. The check looks for each in a
  plugin whose `@widget` line names `versus`. A side's own `score` needs it too, though the check
  can't tell it from the card's.
- `@requires 0.5.28` or newer for a `chart`'s `marks`, `goal` or `series`: an older Kolahal refuses
  them (for `series`, it says `points` is needed). The check looks for each in a plugin whose
  `@widget` line names `chart`.
- `@requires 0.5.28` or newer for a `list` row's `image` or the list's `avatars`: an older Kolahal
  refuses them. The check looks for each in a plugin whose `@widget` line names `list`.
- `@requires 0.5.38` or newer for a plugin that calls `page.show()` or `page.log()`, has a tap with
  `page = "plugin"`, or calls `fmt.clock`, `fmt.day`, `fmt.ago` or `fmt.duration` (a widget alone
  too), and for a `chart`'s `zones`, `last`, `texts` or `empty` and a `list` row's `app`: an older
  Kolahal has none of them, and refuses the fields. The check looks for the chart's fields in a
  plugin whose `@widget` line names `chart`, and for `app` in one whose `@widget` line names `list`.
- `@requires 1.11.0` or newer for a `list`'s `emptyDetail` (the smaller line under its `empty` words): an older
  Kolahal refuses it. A `@widget` line names one kind, and `widget.show` may send another, so the check
  looks for the field in any plugin that has a `@widget` line.
- `@requires 1.17.0` or newer for a `chart`'s `highlight`, on a card or a page: an older Kolahal refuses it.
- For a page, warnings where it differs from
  [How a page is laid out](https://mtwabpin.github.io/kolahal/scripting/api/#how-a-page-is-laid-out):
  a `page.show()` whose answer the code doesn't use (where it is false no page opens, and the plugin
  writes to the log, as with `page.log`); a list with no `title` in a `cards` written out with two
  lists or more; and a button labeled "Previous" or "Next", where the page's `previous` and `next`
  say where they go. `template-page` is a page that passes them.
- In the `pictures` folder, only what [Pictures](#pictures) lists.
- No syntax errors, at most 64 KB, and no line longer than 300 characters.

## What a reviewer looks for

- **It does what its description says**, and nothing else.
- **It says where it connects**: a plugin that has `@connects` lists every host it talks to, and it sends nothing
  about the phone or its owner anywhere the description doesn't mention.
- **It can be read**: no minified or obfuscated code, and no code fetched and run at runtime.
- **No secrets in it**: an API key or token is named with an `@secret` line and read with
  `secrets.get`; each person sets their own on the phone
  ([API keys and other secrets](https://mtwabpin.github.io/kolahal/scripting/overview/#api-keys-and-other-secrets)).
- **It asks for little**: `@uses` only what it needs, and timers no more often than they have to be.
