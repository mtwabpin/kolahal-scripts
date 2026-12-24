// Sample scripts and shaders, with what rules.mjs says of each: "kolahal" as Kolahal's editor would say it
// (and the phone mode of the website's Script check), "library" what this repository asks for besides. Each
// message is "<line>: <words>", its hints after its first line joined by "\n". tools/rules.test.mjs checks
// them all (`node --test tools/rules.test.mjs`). When Kolahal's editor changes its words, change them here with rules.mjs.
// A shader with [count] parameters, p1 to p<count>, that says @requires [requires]: its header ends on line 6.
const knobs = (count, requires) => `// @name Knobs
// @description A tint in many parts
// @author Kolahal
// @version 1.0
// @license MIT
// @requires ${requires}
${Array.from({ length: count }, (_, i) => `// @param p${i + 1} 0.0..1.0 = 0.5 Part ${i + 1}\n`).join('')}uniform shader content;
${Array.from({ length: count }, (_, i) => `uniform float p${i + 1};\n`).join('')}half4 main(float2 xy) { return content.eval(xy) * half(p1); }
`;

export const examples = [
  {
    about: "@shaders, a shader card and shader.redraw and .picture need Kolahal 1.15.0. Without files, the line alone is no error",
    name: "atoms",
    lang: "lua",
    code: `-- @title Atoms
-- @desc An atom a day
-- @author Kolahal
-- @version 1.0
-- @page
-- @shaders shells, lattice
-- @requires 1.14.0
shader.redraw()
local open = page.show{ title = "Atoms", cards = { { kind = "shader", shader = "shells" } } }
`,
    kolahal: [],
    library: [
      "7: It has an @shaders line, so it needs `-- @requires 1.15.0` or newer",
      "7: It has a shader card, so it needs `-- @requires 1.15.0` or newer",
      "7: It calls shader.redraw, so it needs `-- @requires 1.15.0` or newer",
    ],
  },
  {
    about: "@shaders takes names, each once",
    name: "atoms",
    lang: "js",
    code: `// @title Atoms
// @desc An atom a day
// @author Kolahal
// @version 1.0
// @shaders shells, ../shells, shells
// @shaders
// @requires 1.15.0
log("hi");
`,
    kolahal: [
      "5: @shaders ../shells isn't a name: small letters, digits and -, at most 40",
      "6: @shaders needs the names of the shaders it brings, such as rings, waves",
    ],
    library: ["5: @shaders names shells twice"],
  },
  {
    about: "@web and a web card need Kolahal 1.15.0. @web takes files' names, with their endings",
    name: "angles",
    lang: "lua",
    code: `-- @title Angles
-- @desc A question a day
-- @author Kolahal
-- @version 1.0
-- @page
-- @web lesson.html, quiz.js, quiz.js
-- @web photo.png
-- @requires 1.14.0
local open = page.show{ title = "Angles", cards = { { kind = "web", file = "lesson.html", alt = "A question" } } }
`,
    kolahal: ["7: @web photo.png isn't a web file's name: small letters, digits and -, at most 40, then .html, .css, .js or .svg"],
    library: [
      "6: @web names quiz.js twice",
      "8: It has an @web line, so it needs `-- @requires 1.15.0` or newer",
      "8: It has a web card, so it needs `-- @requires 1.15.0` or newer",
    ],
  },
  {
    about: "a web card is a page's: no widget is of its kind",
    name: "angles",
    lang: "lua",
    code: `-- @title Angles
-- @desc A question a day
-- @author Kolahal
-- @version 1.0
-- @widget web
`,
    kolahal: ["5: @widget web isn't a kind: stat, text, list, progress, chart, countdown, buttons, toggles, clock, agenda, image, versus, sky, tiles, columns, table, code, terminal, choice, counter, share, trip, deck, shader"],
    library: [],
  },
  {
    about: "@data lines: numbers a plugin gives a shader, with their array",
    name: "shells",
    lang: "agsl",
    code: `// @name Shells
// @description Rings of dots
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.14.0
// @data electrons 8
// @data spin 4
// @data time 4
// @data lots 65
uniform shader content;
uniform float electrons[8];
uniform float spin[3];
half4 main(float2 xy) { return content.eval(xy) * half(electrons[0]); }
`,
    kolahal: [
      "8: '@data spin' needs 'uniform float spin[4];'",
      "9: '@data time 4' can't be read: write '@data electrons 8', a name that Kolahal doesn't set and 1 to 64 numbers",
      "10: '@data lots 65' can't be read: write '@data electrons 8', a name that Kolahal doesn't set and 1 to 64 numbers",
    ],
    library: ["6: It has an @data line, so it needs `// @requires 1.15.0` or newer"],
  },
  {
    about: "The add calls need a `-- @uses add` line of their own: `@uses todos` only reads",
    name: "keep",
    lang: "lua",
    code: `-- @title Keep
-- @desc Keeps what you type as a todo
-- @author Kolahal
-- @version 1.0
-- @command
-- @uses todos
-- @requires 1.14.0
todos.add(argline, { due = os.time() + 3600 })
`,
    kolahal: ["8: todos.add needs a `-- @uses add` line"],
    library: [],
  },
  {
    about: "@uses add, @share and a notification's buttons need Kolahal 1.14.0",
    name: "keep-2",
    lang: "js",
    code: `// @title Keep
// @desc Keeps a link you share as a todo
// @author Kolahal
// @version 1.0
// @share link
// @uses add
// @requires 1.13.0
const id = todos.add(event.title || event.url);
notify("Kept", event.url, { actions: [{ label: "Undo", args: "undo " + id }] });
`,
    kolahal: [],
    library: [
      "7: It uses add, so it needs `// @requires 1.14.0` or newer",
      "7: It has an @share line, so it needs `// @requires 1.14.0` or newer",
      "7: Its notification has buttons, so it needs `// @requires 1.14.0` or newer",
    ],
  },
  {
    about: "An @share line names text, link or image",
    name: "keep-3",
    lang: "lua",
    code: `-- @title Keep
-- @desc Keeps what you share
-- @author Kolahal
-- @version 1.0
-- @share link, video
-- @requires 1.14.0
store.set("last", event.url)
`,
    kolahal: ["5: @share video isn't valid: text, link, image"],
    library: [],
  },
  {
    about: "A link button needs Kolahal 1.10.0: an older one stops at that log",
    name: "go-link",
    lang: "js",
    code: `// @title Go
// @desc A link under a line
// @author Kolahal
// @version 1.0
// @command
// @requires 1.9.0
log("Ready", null, { actions: [{ label: "Go", args: "go", style: "link" }] });
`,
    kolahal: [],
    library: [
      "6: It has a link button, so it needs `// @requires 1.10.0` or newer",
    ],
  },
  {
    about: "backup.text needs a `-- @uses backup` line, and @uses backup needs Kolahal 1.12.0",
    name: "backup-size",
    lang: "lua",
    code: `-- @title Backup size
-- @desc How large your full backup is
-- @author Kolahal
-- @version 1.0
-- @requires 1.11.0
-- @uses backup
local text = backup.text()
log("Backup", #text .. " bytes")
`,
    kolahal: [],
    library: [
      "5: It uses backup, so it needs `-- @requires 1.12.0` or newer",
    ],
  },
  {
    about: "backup.text without its @uses line",
    name: "backup-size-2",
    lang: "lua",
    code: `-- @title Backup size
-- @desc How large your full backup is
-- @author Kolahal
-- @version 1.0
-- @requires 1.12.0
local text = backup.text()
log("Backup", #text .. " bytes")
`,
    kolahal: [
      "6: backup.text needs a `-- @uses backup` line",
    ],
    library: [],
  },
  {
    about: "schedule.at with its @uses line, on the Kolahal that has it",
    name: "stretch",
    lang: "js",
    code: `// @title Stretch
// @desc Says to stretch, 45 minutes after each time
// @author Kolahal
// @version 1.0
// @command
// @uses schedule
// @requires 1.12.0
schedule.at(Date.now() / 1000 + 45 * 60, { id: "stretch" });
log("Stretch", schedule.list().length + " waiting");
`,
    kolahal: [],
    library: [],
  },
  {
    about: "schedule.at and schedule.cancel without a `-- @uses schedule` line",
    name: "stretch-2",
    lang: "lua",
    code: `-- @title Stretch
-- @desc Says to stretch, 45 minutes after each time
-- @author Kolahal
-- @version 1.0
-- @command
-- @requires 1.12.0
schedule.at(os.time() + 45 * 60)
if argline == "stop" then schedule.cancel() end
`,
    kolahal: [
      "7: schedule.at needs a `-- @uses schedule` line",
    ],
    library: [],
  },
  {
    about: "@uses schedule needs Kolahal 1.12.0",
    name: "stretch-3",
    lang: "lua",
    code: `-- @title Stretch
-- @desc Says to stretch, 45 minutes after each time
-- @author Kolahal
-- @version 1.0
-- @command
-- @requires 1.11.0
-- @uses schedule
schedule.at(os.time() + 45 * 60)
`,
    kolahal: [],
    library: [
      "6: It uses schedule, so it needs `-- @requires 1.12.0` or newer",
    ],
  },
  {
    about: "save = true and an answer's own file need no `@uses files` line",
    name: "picture",
    lang: "lua",
    code: `-- @title Picture
-- @desc Sets a picture from the web as the wallpaper of the lock screen
-- @author Kolahal
-- @version 1.0
-- @command
-- @requires 1.13.0
-- @uses internet, wallpaper
local r = http.request{ url = "https://example.com/today.jpg", save = true }
if r.ok then wallpaper.set(r.file, { where = "lock" }) end
http.request{ url = "https://example.com/copy", method = "PUT", file = r.file }
`,
    kolahal: [],
    library: [],
  },
  {
    about: "A named save, a named file and wallpaper.set with a name each need a `// @uses files` line",
    name: "picture-2",
    lang: "js",
    code: `// @title Picture
// @desc Sets a picture from the web as the wallpaper of the lock screen
// @author Kolahal
// @version 1.0
// @command
// @requires 1.13.0
// @uses internet, wallpaper
// The names below are files in its folder.
await http.request({ url: "https://example.com/today.jpg", save: "today.jpg" });
await http.request({ url: "https://example.com/copy", method: "PUT", file: "today.jpg" });
wallpaper.set("today.jpg");
`,
    kolahal: [
      "9: http.request's save with a name needs a `// @uses files` line",
      "10: http.request's file with a name needs a `// @uses files` line",
      "11: wallpaper.set with a name needs a `// @uses files` line",
    ],
    library: [],
  },
  {
    about: "files and wallpaper.set without their @uses lines",
    name: "picture-3",
    lang: "lua",
    code: `-- @title Picture
-- @desc Sets a picture from the web as the wallpaper of the lock screen
-- @author Kolahal
-- @version 1.0
-- @command
-- @requires 1.13.0
for _, f in ipairs(files.list()) do wallpaper.set(f.name) end
`,
    kolahal: [
      "7: files.list needs a `-- @uses files` line",
      "7: wallpaper.set needs a `-- @uses wallpaper` line",
    ],
    library: [],
  },
  {
    about: "@uses files, @uses wallpaper, and http.request's save and file need Kolahal 1.13.0",
    name: "picture-4",
    lang: "js",
    code: `// @title Picture
// @desc Sets a picture from the web as the wallpaper of the lock screen
// @author Kolahal
// @version 1.0
// @command
// @requires 1.12.0
// @uses internet, files, wallpaper
const r = await http.request({ url: "https://example.com/today.jpg", save: "today.jpg" });
if (r.ok) wallpaper.set(r.file);
const { file } = r;
await http.request({ url: "https://example.com/copy", method: "PUT", file });
`,
    kolahal: [
      "8: http.request's save needs `// @requires 1.13.0` or newer\nAn older Kolahal doesn't save the answer",
      "11: http.request's file needs `// @requires 1.13.0` or newer\nAn older Kolahal sends the request without the file",
    ],
    library: [
      "6: It uses files, so it needs `// @requires 1.13.0` or newer",
      "6: It uses wallpaper, so it needs `// @requires 1.13.0` or newer",
    ],
  },
  {
    about: "A file or save inside a request's body is the server's own: no folder, any Kolahal",
    name: "picture-5",
    lang: "lua",
    code: `-- @title Picture
-- @desc Tells a server which picture to keep
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @command
local r = http.request{ url = "https://example.com/keep", method = "POST", body = { file = "today.jpg", save = "yes" } }
log(r.body)
`,
    kolahal: [],
    library: [],
  },
  {
    about: "db needs no `@uses` line, and neither do db.export(true), files.zip(true) and http.base64 of a run's file",
    name: "rides",
    lang: "lua",
    code: `-- @title Rides
-- @desc Keeps your rides in a database
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @command
-- @requires 1.13.0
db.exec("CREATE TABLE IF NOT EXISTS rides (day TEXT, km REAL)")
db.transaction(function() db.batch("INSERT INTO rides VALUES (?, ?)", { { "2026-12-21", 12 } }) end)
log(#db.query("SELECT day FROM rides"), db.size() .. " bytes")
local copy = db.export(true)
local zip = files.zip(true, { copy, { name = "notes/today.txt", text = "a, b" }, { name = "rides.db", file = copy } })
http.request{ url = "https://example.com/up", method = "POST", body = { content = http.base64(zip) } }
`,
    kolahal: [],
    library: [],
  },
  {
    about: "A named db.export, files.zip and http.base64 each need a `-- @uses files` line",
    name: "rides-2",
    lang: "lua",
    code: `-- @title Rides
-- @desc Keeps your rides in a database
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @command
-- @requires 1.13.0
db.export("rides.db")
files.zip("rides.zip", { db.export(true) })
http.request{ url = "https://example.com/up", method = "POST", body = { content = http.base64("rides.zip") } }
`,
    kolahal: [
      "8: db.export with a name needs a `-- @uses files` line",
      "9: files.zip with a name needs a `-- @uses files` line",
      "10: http.base64 with a name needs a `-- @uses files` line",
    ],
    library: [],
  },
  {
    about: "A file of the folder in a zip needs a `// @uses files` line, whatever the zip's save",
    name: "rides-3",
    lang: "js",
    code: `// @title Rides
// @desc Keeps your rides in a database
// @author Kolahal
// @version 1.0
// @command
// @requires 1.13.0
const a = files.zip(true, ["rides.txt"]);
const b = files.zip(true, [{ name: "a.txt", file: "rides.txt" }]);
const c = files.zip(true, [{ name: "a.txt", text: "rides" }]);
`,
    kolahal: [
      "7: files.zip with a file's name needs a `// @uses files` line",
      "8: files.zip with a file's name needs a `// @uses files` line",
    ],
    library: [],
  },
  {
    about: "With @uses files, names are fine",
    name: "rides-4",
    lang: "js",
    code: `// @title Rides
// @desc Keeps your rides in a database
// @author Kolahal
// @version 1.0
// @command
// @requires 1.13.0
// @uses files
files.zip("rides.zip", ["rides.txt", { name: "rides.db", file: db.export(true) }]);
`,
    kolahal: [],
    library: [],
  },
  {
    about: "db, files.zip and http.base64 need Kolahal 1.13.0",
    name: "rides-5",
    lang: "js",
    code: `// @title Rides
// @desc Keeps your rides in a database
// @author Kolahal
// @version 1.0
// @uses internet
// @command
// @requires 1.12.0
const rows = db.query("SELECT day FROM rides");
const zip = files.zip(true, [{ name: "rides.json", text: JSON.stringify(rows) }]);
await http.request({ url: "https://example.com/up", method: "POST", body: { content: http.base64(zip) } });
`,
    kolahal: [],
    library: [
      "7: It calls db.query, so it needs `// @requires 1.13.0` or newer",
      "7: It calls files.zip, so it needs `// @requires 1.13.0` or newer",
      "7: It calls http.base64, so it needs `// @requires 1.13.0` or newer",
    ],
  },
  {
    about: "backup.zip and backup.files need a `-- @uses backup` line",
    name: "rides-6",
    lang: "lua",
    code: `-- @title Rides
-- @desc Keeps your rides in a database
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @command
-- @requires 1.13.0
local zip = backup.zip()
http.request{ url = "https://example.com/up", method = "PUT", file = zip.file }
`,
    kolahal: [
      "8: backup.zip needs a `-- @uses backup` line",
    ],
    library: [],
  },
  {
    about: "backup.files needs Kolahal 1.13.0, where backup.text needs only 1.12.0",
    name: "rides-7",
    lang: "lua",
    code: `-- @title Rides
-- @desc Keeps your rides in a database
-- @author Kolahal
-- @version 1.0
-- @command
-- @requires 1.12.0
-- @uses backup
for _, part in ipairs(backup.files().files) do log(part.name, part.size) end
`,
    kolahal: [],
    library: [
      "6: It calls backup.files, so it needs `-- @requires 1.13.0` or newer",
    ],
  },
  {
    about: "termux.run needs a `// @uses termux` line, and @uses termux needs Kolahal 1.9.0",
    name: "disk-free",
    lang: "js",
    code: `// @title Disk free
// @desc Free space, from Termux
// @author Kolahal
// @version 1.0
// @requires 1.8.0
// @uses termux
const out = await termux.run("df -h ~");
log(out.stdout);
`,
    kolahal: [],
    library: [
      "5: It uses termux, so it needs `// @requires 1.9.0` or newer",
    ],
  },
  {
    about: "termux.run without its @uses line",
    name: "disk-free-2",
    lang: "js",
    code: `// @title Disk free
// @desc Free space, from Termux
// @author Kolahal
// @version 1.0
// @requires 1.9.0
const out = await termux.run("df -h ~");
log(out.stdout);
`,
    kolahal: [
      "6: termux.run needs a `// @uses termux` line",
    ],
    library: [],
  },
  {
    about: 'A clean library script: nothing to say',
    name: 'world-time',
    lang: 'lua',
    code: `-- @title World time
-- @desc The time in Tokyo
-- @author Kolahal
-- @version 1.0
-- @command
log("Tokyo", os.date("!%H:%M", os.time() + 9 * 3600))
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A widget of a size there is none of, a misspelt directive, and an event that is none',
    name: 'world-clocks',
    lang: 'lua',
    code: `-- @title World clocks
-- @desc Three cities' times
-- @author Kolahal
-- @version 1.3
-- @requires 0.5.8
-- @widget clock 3x2
-- @evrey 1h
-- @on unlok
widget.show{ title = "Tokyo" }
`,
    kolahal: [
      '6: @widget clock 3x2 isn\'t a size: 1x1, 2x1, 2x2, 4x1, 4x2, 4x4',
      '7: Unknown directive @evrey: @every?',
      '8: @on unlok isn\'t an event: unlock, charger, unplug, wifi, offline, vpn, notification, boot, headset, battery, screen-off, do-not-disturb, ringer, power-saver, airplane, theme, alarm, todo, reminder',
    ],
    library: [],
  },
  {
    about: 'A table on the @widget line, a kind of Kolahal 1.12.0, with an older @requires',
    name: 'standings',
    lang: 'lua',
    code: `-- @title Standings
-- @desc The league's table
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @widget table 4x2
log("Standings")
`,
    kolahal: [
    ],
    library: [
      '5: It uses a table widget, so it needs `-- @requires 1.12.0` or newer',
    ],
  },
  {
    about: 'A counter with its fields and the Kolahal it needs: nothing to say',
    name: 'glasses',
    lang: 'lua',
    code: `-- @title Glasses
-- @desc Glasses of water today
-- @author Kolahal
-- @version 1.0
-- @requires 1.12.0
-- @widget counter 2x2
widget.show{ value = 5, goal = 8, step = 1, min = 0, footer = "Since midnight", tap = { args = "set" } }
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A choice at a size it isn\'t made for, and a trip and tiles the code names, without a new enough @requires',
    name: 'heating',
    lang: 'js',
    code: `// @title Heating
// @desc The heating's mode
// @author Kolahal
// @version 1.0
// @requires 1.11.0
// @widget choice 4x4
const card = away ? { kind: "trip" } : { kind: "tiles" };
widget.show(card);
`,
    kolahal: [],
    library: [
      '5: It uses a choice widget, a trip widget, a tiles widget, so it needs `// @requires 1.12.0` or newer',
      '6: @widget choice 4x4: choice is made for 2x1, 2x2, 4x1\nKolahal draws it at 4x4 all the same',
    ],
  },
  {
    about: 'A deck with a button on a card: nothing to say',
    name: 'my-day',
    lang: 'lua',
    code: `-- @title My day
-- @desc The day's things, one at a time
-- @author Kolahal
-- @version 1.0
-- @requires 1.12.0
-- @widget deck 4x1
widget.show{ items = {
  { title = "Lunch", text = "13:00", icon = "calendar" },
  { title = "a chave", back = "the key", button = { icon = "check", tap = { args = "known", label = "I know it" } } },
} }
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A page\'s tables: a variable called mark is none of their fields, a table\'s own strong is',
    name: 'week-table',
    lang: 'lua',
    code: `-- @command
-- @title Week
-- @desc The week as a chart and two tables
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @page
local mark
mark = 2
local p = { title = "Week", cards = {
  { kind = "table", rows = { { "Mon", 5 } } },
  { kind = "table", rows = { { "}", 7 } }, strong = 2 },
} }
if not page.show(p) then page.log(p) end
`,
    kolahal: [],
    library: [
      '6: It uses a table\'s strong, so it needs `-- @requires 1.12.0` or newer',
    ],
  },
  {
    about: 'A countdown that counts up, without a new enough @requires',
    name: 'no-sugar',
    lang: 'lua',
    code: `-- @title No sugar
-- @desc The days without sugar
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.8
-- @widget countdown 2x1
widget.show{ since = 1766361600, label = "Without sugar" }
`,
    kolahal: [],
    library: [
      '5: It uses a countdown\'s since, so it needs `-- @requires 1.12.0` or newer',
    ],
  },
  {
    about: 'A form\'s field of kind choice, and a page\'s table without mark or strong: neither needs 1.12.0',
    name: 'runs-table',
    lang: 'lua',
    code: `-- @command
-- @title Runs
-- @desc The runs of the week as a table
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @page
local field = { name = "shoe", kind = "choice", choices = { "Road", "Trail" } }
local add = { label = "Add", args = "add", form = { fields = { field } } }
local p = { title = "Runs", cards = { { kind = "table", rows = { { "Mon", 5 } } } }, buttons = { add } }
if not page.show(p) then page.log(p) end
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'An empty @icon line and icons that are no names; a name in shape passes, as the font\'s names aren\'t here',
    name: 'icons',
    lang: 'js',
    code: `// @title Icons
// @desc Shows a few icons
// @author Kolahal
// @version 1.0
// @icon
// @icon Sun
// @icon ☀️
// @icon rocket_launch.fill
// @icon sunn
log("Icons");
`,
    kolahal: [
      '5: @icon needs a name: Icons in the reference lists them',
      '6: @icon Sun isn\'t an icon name: Icons in the reference lists them',
      '7: @icon ☀️ isn\'t an icon name: Icons in the reference lists them',
    ],
    library: [],
  },
  {
    about: 'Calls that need a @uses line, a time that is none, and a timer of a screen of its own',
    name: 'inbox',
    lang: 'js',
    code: `// @title Inbox
// @desc Recent notifications
// @author Kolahal
// @version 1.0
// @requires 0.5.29
// @uses tty
// @every 1h
// @at 25:00
const all = notifications.recent();
tty.screen({ start(g) { g.put(0, 0, String(all.length)); } });
`,
    kolahal: [
      '7: @every doesn\'t work with @uses tty: a plugin that draws a full screen runs only when you start it',
      '8: @at 25:00 isn\'t a time: HH:mm, such as 07:30',
      '8: @at doesn\'t work with @uses tty: a plugin that draws a full screen runs only when you start it',
      '9: notifications.recent needs a `// @uses notifications` line',
    ],
    library: [],
  },
  {
    about: 'Package names over a comma, as Kolahal reads them: no problem (check.mjs took the second for a mistake)',
    name: 'chat-ping',
    lang: 'lua',
    code: `-- @title Chat ping
-- @desc A line for each message
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.18
-- @uses notifications
-- @on notification com.example.chat, org.example.mail
log(event.app, event.title)
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A header the library can\'t take, and features of a newer Kolahal than its @requires',
    name: 'Weather',
    lang: 'lua',
    code: `-- @title Weather
-- @version one
-- @requires 0.4.0
-- @option city London The city
-- @secret OWM_KEY api.openweathermap.org
local key = secrets.get("OWM_KEY")
log(fmt.bold(options.city), options.units)
`,
    kolahal: [],
    library: [
      '1: Weather isn\'t a name the library takes\nSmall letters, digits, - and _, at most 40',
      '1: No @desc, @author lines\nThe library needs @title, @desc, @author and @version',
      '2: @version one isn\'t a version: numbers like 1.2',
      '3: It uses fmt, md or logs, so it needs `-- @requires 0.4.1` or newer',
      '3: It has options, so it needs `-- @requires 0.4.7` or newer',
      '5: @secret OWM_KEY needs a few words after the site\nWhat it is and where to get one',
      '7: options.units needs a `@option units <default> <description>` line',
    ],
  },
  {
    about: 'Options that are a number, a day, a time and an app, some with brackets Kolahal can\'t read',
    name: 'water',
    lang: 'lua',
    code: `-- @title Water
-- @desc Counts glasses
-- @author Kolahal
-- @version 1.0
-- @requires 1.18.0
-- @option goal 8 [number 0..20 glasses] What you aim for
-- @option until "" [date today..] The day it ends
-- @option at 07:30 [time] When it tells you
-- @option app "" [app] The app it opens
-- @option most 30 [number 0..20] The most a day
-- @option least [number 0..20] The least a day
log(options.goal, options["until"], options.at, options.app, options.most, options.least)
`,
    kolahal: [
      '10: @option most: its default must be a whole number from 0 to 20, or ""',
      '11: @option least: its default goes before [number]',
    ],
    library: [],
  },
  {
    about: 'A request that waits longer than 30 seconds, in a script for an older Kolahal: said for the phone too',
    name: 'slow-answer',
    lang: 'js',
    code: `// @title Slow answer
// @desc Asks a slow server
// @author Kolahal
// @version 1.0
// @uses internet
// @connects example.com
const r = await http.request({ url: "https://example.com/slow", method: "POST", timeout: 60 });
log(r.body);
`,
    kolahal: [
      '7: http.request\'s timeout needs `// @requires 0.5.23` or newer\nAn older Kolahal stops a request after 30 s',
    ],
    library: [],
  },
  {
    about: 'A request that signs in with auth, in a script for an older Kolahal, which sends it without: said for the phone too',
    name: 'folder-list',
    lang: 'lua',
    code: `-- @title Folder list
-- @desc What is in a WebDAV folder
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @requires 1.9.0
-- @secret PASSWORD * The password for your user on the server
-- @option url "" The folder's address
-- @option user "" Your user name on the server
local r = http.request{
  url = options.url, method = "PROPFIND",
  auth = { user = options.user, password = secrets.get("PASSWORD") },
}
log(r.body)
`,
    kolahal: [
      '10: http.request\'s auth needs \`-- @requires 1.12.0\` or newer\nAn older Kolahal sends the request without it',
    ],
    library: [],
  },
  {
    about: 'A field called auth inside a request\'s body is the server\'s own: any Kolahal sends it',
    name: 'sign-in',
    lang: 'js',
    code: `// @title Sign in
// @desc Asks a server for a session
// @author Kolahal
// @version 1.0
// @uses internet
// @connects example.com
const r = await http.request({ url: "https://example.com/session", method: "POST", body: { auth: { user: "sam" } }, headers: { auth: "x" } });
log(r.body);
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A chart\'s marks and goal in a script for an older Kolahal, which refuses them',
    name: 'spending',
    lang: 'lua',
    code: `-- @title Spending
-- @desc This month's spending against a budget
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.23
-- @widget chart 4x2
local goal = 1500
widget.show{
  kind = "chart", points = { 0, 610, 690, 1240 }, value = "1,240",
  goal = { value = goal, label = "Budget" },
  marks = { { at = 2, label = "Rent" } },
}
`,
    kolahal: [],
    library: [
      '5: It uses a chart\'s marks, a chart\'s goal, so it needs `-- @requires 0.5.28` or newer',
    ],
  },
  {
    about: 'The same with @requires 0.5.28: nothing to say',
    name: 'savings',
    lang: 'js',
    code: `// @title Savings
// @desc Saved this year against a goal
// @author Kolahal
// @version 1.0
// @requires 0.5.28
// @widget chart 2x2
widget.show({ kind: "chart", points: [100, 250, 400], goal: { value: 1000 }, marks: [{ at: 2 }] });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A chart\'s series in a script for an older Kolahal, which says points is needed',
    name: 'steps-weeks',
    lang: 'lua',
    code: `-- @title Steps by week
-- @desc This week's steps against last week's
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.27
-- @widget chart 4x2
widget.show{
  kind = "chart", value = "8,210", label = "Steps today",
  series = {
    { label = "This week", points = { 6100, 7400, 5200, 8210 } },
    { label = "Last week", color = "info", points = { 5800, 6900, 7000, 6400 } },
  },
}
`,
    kolahal: [],
    library: [
      '5: It uses a chart\'s series, so it needs \`-- @requires 0.5.28\` or newer',
    ],
  },
  {
    about: 'A list row\'s image and the list\'s avatars in a script for an older Kolahal, which refuses them',
    name: 'headlines',
    lang: 'lua',
    code: `-- @title Headlines
-- @desc Today's headlines with their pictures
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @connects example.com
-- @requires 0.5.23
-- @widget list 4x2
widget.show{
  kind = "list", avatars = false,
  items = {
    { title = "Rail line opens", image = "https://example.com/rail.jpg" },
  },
}
`,
    kolahal: [],
    library: [
      '7: It uses a list row\'s image, a list\'s avatars, so it needs `-- @requires 0.5.28` or newer',
    ],
  },
  {
    about: 'The same with @requires 0.5.28: nothing to say; an image card\'s image needs no 0.5.28',
    name: 'up-next',
    lang: 'js',
    code: `// @title Up next
// @desc The next episodes, with their hosts
// @author Kolahal
// @version 1.0
// @uses internet
// @connects example.com
// @requires 0.5.28
// @widget list 2x2
widget.show({ kind: "list", avatars: true, items: [{ title: "Slow mornings", image: "https://example.com/a.jpg" }] });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'An image card\'s image is no list field: nothing to say for an older Kolahal',
    name: 'daily-picture',
    lang: 'js',
    code: `// @title Daily picture
// @desc A picture a day
// @author Kolahal
// @version 1.0
// @uses internet
// @connects example.com
// @requires 0.5.23
// @widget image 2x2
widget.show({ kind: "image", image: "https://example.com/today.jpg", alt: "Today's picture" });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'device.unlockLimit in a script for an older Kolahal, which has no such call',
    name: 'unlock-left',
    lang: 'js',
    code: `// @title Unlocks left
// @desc How many unlocks are left today
// @author Kolahal
// @version 1.0
// @requires 0.5.8
const limit = device.unlockLimit();
log(limit === null ? "No limit" : \`\${limit - device.unlocks()} left\`);
`,
    kolahal: [],
    library: [
      '5: It calls device.unlockLimit, so it needs \`// @requires 0.5.28\` or newer',
    ],
  },
  {
    about: 'A page, a tap that opens it, and a chart\'s zones and last in a script for an older Kolahal, which has no pages',
    name: 'month-dots',
    lang: 'lua',
    code: `-- @title Month of dots
-- @desc The days of this month you walked, as dots
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.33
-- @widget chart 4x2
-- @page month
local card = {
  kind = "chart", style = "dots", points = { 1, 0, 1, 1 }, last = "2026-12-04",
  zones = { { from = 0, color = "dim" }, { from = 1, color = "good" } },
  tap = { args = "month", page = "plugin" },
}
if args[1] == "month" and page.show{ title = "This month", cards = { card } } then return end
widget.show(card)
`,
    kolahal: [],
    library: [
      '5: It uses a chart\'s zones, a chart\'s last, so it needs \`-- @requires 0.5.38\` or newer',
      '5: It calls page.show, so it needs \`-- @requires 0.5.38\` or newer',
      '5: A tap opens its page, so it needs \`-- @requires 0.5.38\` or newer',
    ],
  },
  {
    about: 'The same in JavaScript with @requires 0.5.38: nothing to say',
    name: 'month-dots-js',
    lang: 'js',
    code: `// @title Month of dots
// @desc The days of this month you walked, as dots
// @author Kolahal
// @version 1.0
// @requires 0.5.38
// @widget chart 4x2
// @page month
const card = {
  kind: "chart", style: "dots", points: [1, 0, 1, 1], last: "2026-12-04",
  zones: [{ from: 0, color: "dim" }, { from: 1, color: "good" }],
  tap: { args: "month", page: "plugin" },
};
if (!(args[0] === "month" && page.show({ title: "This month", cards: [card] }))) widget.show(card);
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A chart\'s highlight in a stat plugin for an older Kolahal, which refuses the field',
    name: 'busy-hours',
    lang: 'lua',
    code: `-- @title Busy hours
-- @desc The hours the phone is used most
-- @author Kolahal
-- @version 1.0
-- @requires 1.16.0
-- @widget stat 2x2
widget.show{ kind = "chart", style = "bars", points = { 4, 9, 6 }, highlight = false }
`,
    kolahal: [],
    library: [
      '5: It uses a chart\'s highlight, so it needs \`-- @requires 1.17.0\` or newer',
    ],
  },
  {
    about: 'A highlight that is no chart\'s field: nothing to say',
    name: 'marker',
    lang: 'js',
    code: `// @title Marker
// @desc A color to mark with
// @author Kolahal
// @version 1.0
// @requires 1.16.0
// @widget stat 2x2
const colors = { highlight: "warn" };
widget.show({ kind: "stat", value: "1", color: colors.highlight });
if (args[0]) widget.show({ kind: "chart", points: [1, 2] });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'An empty list\'s emptyDetail in a stat plugin for an older Kolahal, which refuses the field',
    name: 'next-match',
    lang: 'js',
    code: `// @title Next match
// @desc The live match, or when the next one is
// @author Kolahal
// @version 1.0
// @requires 0.5.38
// @widget stat 2x2
if (live) widget.show({ kind: "stat", value: "1", label: "Live" });
else widget.show({ kind: "list", items: [], empty: "No live match", emptyDetail: "Next: IND v AUS" });
`,
    kolahal: [],
    library: [
      '5: It uses a list\'s emptyDetail, so it needs \`// @requires 1.11.0\` or newer',
    ],
  },
  {
    about: 'The same with @requires 1.11.0, and a variable called emptyDetail is no field: nothing to say',
    name: 'next-match-new',
    lang: 'js',
    code: `// @title Next match
// @desc The live match, or when the next one is
// @author Kolahal
// @version 1.0
// @requires 1.11.0
// @widget stat 2x2
const emptyDetail = "Next: IND v AUS";
if (live) widget.show({ kind: "stat", value: "1", label: "Live" });
else widget.show({ kind: "list", items: [], empty: "No live match", emptyDetail });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A gauge\'s zones and a variable called last are no chart\'s: nothing to say for an older Kolahal',
    name: 'battery-gauge',
    lang: 'lua',
    code: `-- @title Battery gauge
-- @desc The battery as a gauge
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.17
-- @widget progress 2x2
local last = device.battery().level
widget.show{ style = "gauge", value = last, max = 100, zones = { { from = 0, color = "error" }, { from = 20, color = "good" } } }
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A form, a menu, a card\'s button and form.error in a script for an older Kolahal: said for the phone too',
    name: 'days',
    lang: 'lua',
    code: `-- @title Days
-- @desc Days to remember
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.28
-- @widget list 4x2
local names = {}
if event and event.values then
  if #names >= 12 then return form.error("The list is full") end
end
local add = { args = "add", label = "Add a day", form = { fields = { { name = "what", kind = "text" } } } }
local rows = { { title = "Holidays", menu = { { label = "Remove", args = "rm 1", danger = true } } } }
widget.show{ items = rows, button = { icon = "add", tap = add } }
`,
    kolahal: [
      '9: form.error needs \`-- @requires 0.5.33\` or newer\nAn older Kolahal has no forms',
      '11: A form needs \`-- @requires 0.5.33\` or newer\nAn older Kolahal has no forms',
      '12: A menu needs \`-- @requires 0.5.33\` or newer\nAn older Kolahal has no menus on a card',
      '13: A card\'s button needs \`-- @requires 0.5.33\` or newer\nAn older Kolahal has no button in a card\'s title row',
    ],
    library: [],
  },
  {
    about: 'A log line\'s button with a form, with @requires 0.5.33: nothing to say',
    name: 'snooze',
    lang: 'js',
    code: `// @title Snooze
// @desc Asks how long to snooze for
// @author Kolahal
// @version 1.0
// @requires 0.5.33
// @command
if (event && event.values) return log(\`Snoozed for \${event.values.minutes} min\`);
log("Battery at 92%", { actions: [{ label: "Snooze", args: "snooze", form: { fields: [{ name: "minutes", kind: "number" }] } }] });
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A list widget whose code sets a goal: not a chart\'s field, so no @requires is asked for',
    name: 'targets',
    lang: 'lua',
    code: `-- @title Targets
-- @desc This week's targets
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.8
-- @widget list 4x2
local t = {}
t.goal = 5
widget.show{ kind = "list", items = { { title = "Run", trailing = t.goal } } }
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A call that isn\'t in the API, when the API\'s names are given (the website and check.mjs have them)',
    name: 'typo',
    lang: 'lua',
    api: { names: ['http', 'http.get', 'http.request', 'log'], namespaces: ['http'] },
    code: `-- @title Typo
-- @desc A misspelt call
-- @author Kolahal
-- @version 1.0
-- @connects example.com
local r = http.gte("https://example.com")
log(r.body)
`,
    kolahal: ['6: http.gte isn\'t in the API: http.get?'],
    library: [],
  },
  {
    about: 'A page of its own (Kolahal 0.5.38): @page and page.show, with the log when there is no page',
    name: 'steps',
    lang: 'lua',
    api: { names: ['log', 'page', 'page.show'], namespaces: ['page'] },
    code: `-- @title Steps
-- @desc Steps a day, on a page of its own
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @command
-- @page week
local shown = args[1] == "week" and page.show{ title = "Steps", cards = { { kind = "stat", size = "4x1", value = "6,240" } } }
if not shown then log("Steps today: 6,240") end
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A misspelt @page line and a misspelt page.show',
    name: 'steps-typo',
    lang: 'js',
    api: { names: ['log', 'page', 'page.show'], namespaces: ['page'] },
    code: `// @title Steps
// @desc Steps a day, on a page of its own
// @author Kolahal
// @version 1.0
// @requires 0.5.38
// @command
// @pgae week
if (!page.shw({ title: "Steps", cards: [] })) log("Steps today: 6,240");
`,
    kolahal: ['7: Unknown directive @pgae: @page?', '8: page.shw isn\'t in the API: page.show?'],
    library: [],
  },
  {
    about: 'page.show with no @page line, so gui <name> doesn\'t offer the page',
    name: 'steps-page',
    lang: 'js',
    code: `// @title Steps
// @desc Steps a day, on a page of its own
// @author Kolahal
// @version 1.0
// @requires 0.5.38
// @command
if (!page.show({ title: "Steps", cards: [{ kind: "stat", size: "4x1", value: "6,240" }] })) log("Steps today: 6,240");
`,
    kolahal: [],
    library: [
      '7: page.show needs a `// @page` line\ngui steps-page opens the page only with one, and runs the plugin with its words',
    ],
  },
  {
    about: 'An @page line whose word the code never reads, so the page gui <name> opens doesn\'t fill as meant',
    name: 'steps-week',
    lang: 'lua',
    code: `-- @title Steps
-- @desc Steps a day, on a page of its own
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @command
-- @page week
if args[1] == "month" and page.show{ title = "Steps", cards = { { kind = "stat", size = "4x1", value = "6,240" } } } then return end
log("Steps today: 6,240") -- the week's isn't kept
`,
    kolahal: [],
    library: [
      '7: @page week: the code never reads "week"\ngui steps-week runs the plugin with it to open the page',
    ],
  },
  {
    about: 'Times in the app\'s words, page.log and a row\'s app in a widget for an older Kolahal, which has none of them',
    name: 'apps-today',
    lang: 'lua',
    code: `-- @title Apps today
-- @desc The apps used today, and when each was last
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.33
-- @widget list 4x2
-- @command
local rows = { { title = "YouTube", app = "com.google.android.youtube", trailing = fmt.ago(os.time() - 600) } }
widget.show{ items = rows }
page.log{ title = "Apps today", cards = { { kind = "list", items = rows } } }
`,
    kolahal: [],
    library: [
      '5: It uses a row\'s app, so it needs \`-- @requires 0.5.38\` or newer',
      '5: It calls page.log, so it needs \`-- @requires 0.5.38\` or newer',
      '5: It calls fmt.ago, so it needs \`-- @requires 0.5.38\` or newer',
    ],
  },
  {
    about: 'A chart\'s texts and empty in a widget for an older Kolahal, which refuses them',
    name: 'sleep-chart',
    lang: 'js',
    code: `// @title Sleep
// @desc Hours of sleep a night, this week
// @author Kolahal
// @version 1.0
// @requires 0.5.28
// @widget chart 2x2
widget.show({ points: [7.5, 6], texts: ["7h 30m", "6h"], empty: "The line starts tomorrow" });
`,
    kolahal: [],
    library: [
      '5: It uses a chart\'s texts, a chart\'s empty, so it needs \`// @requires 0.5.38\` or newer',
    ],
  },
  {
    about: 'An app, texts and empty that are no row\'s and no chart\'s, in a widget for an older Kolahal: nothing to say',
    name: 'app-count',
    lang: 'lua',
    code: `-- @title App count
-- @desc How many apps are installed
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.33
-- @widget stat 2x1
-- @uses apps
local app = apps.list()[1]
local seen = { app = app, texts = 0, empty = #apps.list() == 0 }
widget.show{ value = #apps.list(), label = "apps", tap = { args = "list", page = "log" } }
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A page against how a page is laid out: its answer unused, two lists without titles, and a "Previous" button',
    name: 'runs-month',
    lang: 'lua',
    code: `-- @title Runs
-- @desc The runs of a month
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @command
-- @page month
if args[1] == "month" then
  page.show{ title = "Runs", subtitle = "December 2026", cards = {
    { kind = "list", items = { { title = "Fri 11", trailing = "5 km" } } },
    { kind = "list", items = { { title = "Best", trailing = "10 km" } } },
  }, buttons = { { label = "Previous", args = "month 2026-11" } } }
end
`,
    kolahal: [],
    library: [
      '9: page.show\'s answer isn\'t used\nWhere it is false, no page opens: page.log writes the page to the log',
      '10: A list on the page has no title\nWith two lists or more, each has its own title, and its count as its badge',
      '11: A list on the page has no title\nWith two lists or more, each has its own title, and its count as its badge',
      '12: "Previous" doesn\'t say where it goes\nThe page\'s previous and next name it, such as November or Fri 11',
    ],
  },
  {
    about: 'The same page as it is laid out, in JavaScript: nothing to say',
    name: 'runs-month-js',
    lang: 'js',
    code: `// @title Runs
// @desc The runs of a month
// @author Kolahal
// @version 1.0
// @requires 0.5.38
// @command
// @page month
const p = { title: "Runs", subtitle: "December 2026", cards: [
  { kind: "list", title: "Every run", badge: "1", items: [{ title: fmt.day(1797000000), trailing: "5 km" }] },
  { kind: "list", title: "Best", items: [{ title: "Longest", trailing: "10 km" }] },
], previous: { label: "November", args: "month 2026-11" }, refresh: { args: "month" } };
if (args[0] === "month" && !page.show(p)) page.log(p);
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'An @page line in a plugin that never calls page.show: gui <name> has no page to open',
    name: 'steps-log',
    lang: 'lua',
    code: `-- @title Steps
-- @desc Steps a day
-- @author Kolahal
-- @version 1.0
-- @requires 0.5.38
-- @command
-- @page week
if args[1] == "week" then log("Steps this week: 41,200") end
`,
    kolahal: [],
    library: [
      '7: @page needs a page.show call\nWithout one gui steps-log has no page to open',
    ],
  },
  {
    about: 'A service named in full: the hosts it reaches, its name, its terms and what its answers are',
    name: 'slang',
    lang: 'js',
    code: `// @title Slang
// @desc Slang from Urban Dictionary
// @author Kolahal
// @version 1.0
// @uses internet
// @connects api.urbandictionary.com
// @service Urban Dictionary
// @terms https://urbandictionary.help/tos/
// @content people
const r = await http.get("https://api.urbandictionary.com/v0/define?term=yeet");
log(r.body);
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A script that uses the internet without @connects: allowed, it may reach any site',
    name: 'no-hosts',
    lang: 'lua',
    code: `-- @title No hosts
-- @desc Fetches without saying where
-- @author Kolahal
-- @version 1.0
-- @uses internet
log(http.get("https://example.com").body)
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A request without a `-- @uses internet` line: Kolahal stops it, so the editor says it',
    name: 'no-line',
    lang: 'lua',
    code: `-- @title No line
-- @desc Fetches without the line
-- @author Kolahal
-- @version 1.0
log(http.get("https://example.com").body)
`,
    kolahal: ['5: http.get needs a `-- @uses internet` line'],
    library: [],
  },
  {
    about: 'A link in a line needs the internet too, in the comment style of its language',
    name: 'a-link',
    lang: 'js',
    code: `// @title A link
// @desc Logs a line that opens a page
// @author Kolahal
// @version 1.0
log("Kolahal", "", { url: "https://mtwabpin.github.io/kolahal/" });
`,
    kolahal: ['5: url needs a `// @uses internet` line'],
    library: [],
  },
  {
    about: '@uses termux and @uses commands bring the internet along: no second word',
    name: 'phone-tools',
    lang: 'lua',
    code: `-- @title Phone tools
-- @desc Runs a command in Termux and one of Kolahal's
-- @author Kolahal
-- @version 1.0
-- @requires 1.9.0
-- @uses termux, commands
log("Uptime", termux.run("uptime").stdout, { url: "https://termux.dev/" })
launcher.run("wiki uptime")
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'An empty @connects line: an error, as it lists no host and reaches none',
    name: 'empty-hosts',
    lang: 'lua',
    code: `-- @title Empty hosts
-- @desc A @connects line with nothing after it
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @connects
log(http.get("https://example.com").body)
`,
    kolahal: [
      '6: @connects needs a host: api.example.com, *.example.com, or * for any address',
    ],
    library: [],
  },
  {
    about: 'Hosts written as addresses, * beside a host, an address that isn\'t https, two @service lines and a kind that is none',
    name: 'bad-hosts',
    lang: 'lua',
    code: `-- @title Bad hosts
-- @desc Lines that aren't written as Kolahal reads them
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @connects https://api.example.com/v1 example.com:8080 *.example.org
-- @connects *
-- @service Example
-- @service Example API
-- @terms http://example.com/terms
-- @content news
log(http.get("https://api.example.com/v1").body)
`,
    // Kolahal's editor names the first word that isn't a host, and each later @service, @terms or
    // @content line.
    kolahal: [
      '6: @connects https://api.example.com/v1 isn\'t a host: no scheme, path or port, such as api.example.com',
      '9: Only the first @service line counts',
      '10: @terms needs an https address of the service\'s terms',
      '11: @content news isn\'t a kind: ai, people, data',
    ],
    library: [
      '6: @connects * stands alone\nIt covers every host',
    ],
  },
  {
    about: 'A one-word host, which Kolahal takes and the library doesn\'t, an empty @service and @content, and a second @terms',
    name: 'blank-service',
    lang: 'lua',
    code: `-- @title Blank service
-- @desc Service lines with nothing after them
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @connects localhost
-- @service
-- @terms https://example.com/terms
-- @terms https://example.com/privacy
-- @content
log(http.get("http://localhost/").body)
`,
    kolahal: [
      '7: @service needs the service\'s name, such as Urban Dictionary',
      '9: Only the first @terms line counts',
      '10: @content needs a kind: ai, people, data',
    ],
    library: [
      '6: @connects localhost isn\'t a host: such as api.example.com, *.example.com or *\nNo https://, path or port',
      '6: No @service line\nKolahal\'s notice names the service and links its terms or privacy page',
    ],
  },
  {
    about: 'An AI service without @content ai, and a service with no @service or @terms (a warning)',
    name: 'ask',
    lang: 'js',
    code: `// @title Ask
// @desc Asks a model
// @author Kolahal
// @version 1.0
// @uses internet
// @connects api.openai.com
const r = await http.request({ url: "https://api.openai.com/v1/responses", method: "POST", body: "{}" });
log(r.body);
`,
    kolahal: [],
    library: [
      '6: It reaches api.openai.com, an AI service, so it needs a `// @content ai` line',
      '6: No @service, @terms lines\nKolahal\'s notice names the service and links its terms or privacy page',
    ],
  },
  {
    about: 'Any address the person gives it: * alone, and no service to name',
    name: 'any-feed',
    lang: 'lua',
    code: `-- @title Any feed
-- @desc The newest item of the feed you set
-- @author Kolahal
-- @version 1.0
-- @uses internet
-- @requires 0.4.7
-- @option feed "" The feed's address
-- @connects *
local feed = rss.fetch(options.feed)
log(feed.items[1].title)
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A shader with eight words to choose from and the seed uniform, as Kolahal takes them (check.mjs took two to four, and no seed)',
    name: 'tiles',
    lang: 'agsl',
    code: `// @name Tiles
// @description Tiles in a shape you pick
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 0.5.17
// @param shape a|b|c|d|e|f|g|h = a Shape
uniform shader content;
uniform float2 resolution;
uniform float shape;
uniform float seed;
half4 main(float2 xy) {
  return content.eval(xy) * half4(half(shape / 8.0 + seed * 0.0), 1, 1, 1);
}
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A shader Kolahal can\'t use, and lines it leaves out',
    name: 'template-crt',
    lang: 'agsl',
    code: `// @name My CRT
// @fps 144
// @param amount 2.0..1.0 = 1.0 Amount
uniform float time;
uniform float3 resolution;
uniform float glow;
half4 main(float2 xy) { return half4(1); }
`,
    kolahal: [
      '1: it needs \'uniform shader content;\', the surface it draws over',
      '2: \'@fps 144\': write a whole number from 1 to 120',
      '3: \'@param amount 2.0..1.0 = 1.0 Amount\' can\'t be read: write \'@param amount 0.0..2.0 = 1.0 Title\' or \'@param shape a|b = a Title\'',
      '5: \'resolution\' must be a float2, not float3',
    ],
    library: [
      '1: template-crt: template-… names are for the templates that come with Kolahal',
      '1: No @description, @author, @version, @license, @requires lines\nThe library needs @name, @description, @author, @version, @license and @requires',
      '4: It reads time, which only moves in a shader with // @animated (or @once)',
      '6: uniform glow: Kolahal doesn\'t set it, so it stays 0\nMake it a const, or a @param',
    ],
  },
  {
    about: 'A shader with 24 parameters, the most, for Kolahal 1.3.0',
    name: 'knobs',
    lang: 'agsl',
    code: knobs(24, '1.3.0'),
    kolahal: [],
    library: [],
  },
  {
    about: 'A shader with 9 parameters for a Kolahal before 1.3.0, which takes 8',
    name: 'knobs',
    lang: 'agsl',
    code: knobs(9, '0.5.17'),
    kolahal: [],
    library: [
      '6: It has 9 parameters, so it needs `// @requires 1.3.0` or newer\nKolahal before 1.3.0 takes up to 8, and refuses a shader with more',
    ],
  },
  {
    about: 'A shader with 25 parameters, one more than Kolahal takes: it reads the first 24',
    name: 'knobs',
    lang: 'agsl',
    code: knobs(25, '1.3.0'),
    kolahal: [
      '31: it has 25 parameters, and can have 24',
    ],
    library: [
      // Kolahal reads the first 24, so the 25th's uniform is one it doesn't set.
      '57: uniform p25: Kolahal doesn\'t set it, so it stays 0\nMake it a const, or a @param',
    ],
  },
  {
    about: 'A shader with a photo the person picks (@image), for Kolahal 1.4.0: the photo and its size are Kolahal\'s',
    name: 'frame',
    lang: 'agsl',
    code: `// @name Frame
// @description A photo of yours, framed
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.4.0
// @image photo Your photo
uniform shader content;
uniform float2 resolution;
uniform shader photo;
uniform float2 photoSize;
half4 main(float2 xy) {
  if (photoSize.x <= 0.0) return content.eval(xy);
  return photo.eval(xy / resolution * photoSize);
}
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A shader that needs its photo (@image … required), as photo-frame does: the last word isn\'t the label\'s',
    name: 'frame',
    lang: 'agsl',
    code: `// @name Frame
// @description A photo of yours, framed
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.4.0
// @image photo Your photo required
uniform shader content;
uniform float2 resolution;
uniform shader photo;
uniform float2 photoSize;
half4 main(float2 xy) {
  if (photoSize.x <= 0.0) return content.eval(xy);
  return photo.eval(xy / resolution * photoSize);
}
`,
    kolahal: [],
    library: [],
  },
  {
    about: 'A shader with a photo for a Kolahal before 1.4.0, which refuses a second shader input',
    name: 'frame',
    lang: 'agsl',
    code: `// @name Frame
// @description A photo of yours, framed
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.3.0
// @image photo Photo
uniform shader content;
uniform shader photo;
uniform float2 photoSize;
half4 main(float2 xy) { return photoSize.x > 0.0 ? photo.eval(xy) : content.eval(xy); }
`,
    kolahal: [],
    library: [
      '6: It has an @image line, so it needs `// @requires 1.4.0` or newer\nKolahal before 1.4.0 refuses its photo\'s uniform',
    ],
  },
  {
    about: 'A photo\'s line without its uniforms, a second line, and a shader input without a line',
    name: 'frame',
    lang: 'agsl',
    code: `// @name Frame
// @description A photo of yours, framed
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.4.0
// @image photo Photo
// @image other Other
uniform shader content;
uniform float photoSize;
uniform shader noise;
half4 main(float2 xy) { return content.eval(xy); }
`,
    kolahal: [
      '7: \'@image photo\' needs \'uniform shader photo;\', the photo',
      '8: \'@image other Other\': a shader takes one photo, so this line is left out',
      '10: \'photoSize\' must be a float2, not float',
      '11: \'noise\': the only shader inputs are content and a photo\'s (\'// @image noise Photo\')',
    ],
    library: [],
  },
  {
    about: 'An @image line that names a uniform Kolahal sets: left out',
    name: 'frame',
    lang: 'agsl',
    code: `// @name Frame
// @description A photo of yours, framed
// @author Kolahal
// @version 1.0
// @license MIT
// @requires 1.4.0
// @image time Photo
uniform shader content;
half4 main(float2 xy) { return content.eval(xy); }
`,
    kolahal: [
      '7: \'@image time Photo\': write \'@image photo Photo\', a name that Kolahal doesn\'t set, then a label',
    ],
    library: [],
  },
];
