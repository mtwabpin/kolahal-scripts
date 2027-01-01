# Kolahal plugins and shaders

Plugins and shaders for [Kolahal](https://github.com/mtwabpin/kolahal), the touch optimized terminal style launcher
for Android, by Kolahal and by the people who use it. Since Kolahal 1.16.0 none come with the app: this is where it gets
them, and each is updated here without waiting for a new version of the app.

- A plugin is a Lua or JavaScript file that runs in Kolahal's plugin sandbox: on a timer, when something happens on the
  phone, or as a command you type.
- A [shader](#shaders) is an effect that Kolahal draws over the home screen.

## Getting a plugin

- **In Kolahal**: Plugins → Get plugins lists the plugins here, with what each one uses, and installs them.
- **Or by hand**: download a plugin's file, then Plugins → Import (the ⬆ at the top).

A plugin you add arrives switched off. Switching it on shows what it asks to use (your apps, your
notifications, the clipboard, running commands), and you can switch any of it
off, then or later.

## Updates

Kolahal looks for a newer version of the plugins and shaders you installed from here once a day, when the home screen
shows, and installs it. It leaves one that you edited as it is.

## What's here

- `scripts/<name>/<name>.lua` or `.js`: one folder per plugin. The plugin's name is the command you
  type to run it.
- Each plugin describes itself in its first lines: `@title`, `@desc`, `@author`, `@version`, and
  what it uses, the hosts it reaches (`@connects`) and when it runs. [Describing a plugin](https://mtwabpin.github.io/kolahal/scripting/overview/#describing-a-plugin)
  lists them all.
- Plugins named `template-…` are starting points: short, commented plugins that show one way of
  working each: a command you type, a timer, an event on the phone, an API key, a fetch, every kind
  of log line, three widgets, a page of its own (`template-page`, Kolahal 0.5.38), and a full
  screen of its own (`template-screen`, Kolahal 0.5.17). Each comes in Lua and in JavaScript (`-js`). They are here to read:
  the app has its own copies, under **Start from a template**, and Get plugins leaves them out.
- `claude`, `gpt`, `gemini` and `openrouter` ask an AI model a question, each with your own API key
  from that company (`openrouter`: one key for many companies' models), and `ollama` asks a model
  on your own Ollama server. Each is its own command: `claude why is the sky blue` (Kolahal 0.5.23).
- Those by Kolahal, such as `weather`, `hn` and `countdown`, came with the app until 1.16.0. Those named
  `tty-…`, such as `tty-matrix`, draw the whole screen (Kolahal 0.5.17).
- More widgets by Kolahal: `days-since`, `app-time`, `unlock-times`, `notifiers`, `unread-feeds`, `books`,
  `coin-dice`, `subscriptions`, `habits`, `mood` and `weight` (Kolahal 0.5.32).
- `elements` shows the 118 chemical elements, one each day: the electron shells and the crystal lattice as moving
  pictures, the periodic table, the facts, and a still picture as the wallpaper, each day if you like (Kolahal 1.15.0;
  the pictures need Android 13).
- `molecules` has twelve molecules, from water to DNA, as models you turn and zoom, each with its formula and a
  fact (Kolahal 1.15.0; the models need Android 11). [Where the shapes come from](scripts/molecules/README.md).
- `math` has fifteen short lessons, each a drawing you move with a finger and three questions: from the sine wave, the
  circle, Pythagoras and the straight line to vectors, compound interest, chance and the average (Kolahal 1.15.0; the
  drawings need Android 11).
- `finance` has three lessons of the same kind about money over the years: what inflation takes, how savings compound,
  and why the first years of a home loan are mostly interest (Kolahal 1.15.0; the drawings need Android 11).
- `highlights` puts a quote from a book on the lock screen, another one each day: a short one under hills, a long one on
  a plain page. The quotes are a list in its code, to change for yours (Kolahal 1.26.0, Android 13).
- Your days (Kolahal 1.16.0): `year` is your year on this phone, one page after another, with a sentence to share, and
  `week` the last seven days next to the seven before. `journal` keeps one line about each day, `birthdays` shows whose
  birthday is next, and `focus` is 25 minutes of work, then a break. `breathe` is a circle to breathe with.
- Lists and money (Kolahal 1.16.0): `plants` shows which plants want water today, `packing` keeps packing lists to tick
  off and use again, `spent` notes what you spend, by kind and month: `spent 250 lunch`. `split` splits a bill,
  `split 1840 4`, or the costs of a whole trip.
- Handy (Kolahal 1.16.0): `sizes` has tables of shoes, clothes, rings, paper and screws, with your own size marked.
  `text-tools` counts a text's words and gives it in other forms to copy.
- Something each day (Kolahal 1.16.0): `word` is Wiktionary's word of the day, `onthisday` who was born and what
  happened on this day, from Wikipedia, and `puzzle` the daily chess puzzle of Lichess, on a board. `tonight` shows the
  stars, the moon and the planets over your city, also as the wallpaper, without internet. The board and the sky need
  Android 13.
- Learning (Kolahal 1.16.0; the pages need Android 11): `cards` asks your own flashcards again after 1, 2, 4 days and so
  on, and `morse` teaches Morse and translates it. `element-quiz` asks about the 118
  elements.
- Games (Kolahal 1.16.0, Android 11): `sudoku`, `2048` and `mines`.
- Around the day: `snippets` keeps texts you use often, and a tap copies one. `shopping` is a shopping list in the
  order of the shop, with what you bought before, `episodes` shows which episode comes next in each series you watch,
  and `gym` keeps your exercises with the weights and reps of last time (Kolahal 1.16.0).
- What the phone knows: `sleep` shows how long you slept, going by when you put the phone down and took it up, and
  `left-on` reminds you when the phone has been on silent, in Do Not Disturb or in airplane mode for hours (Kolahal
  1.18.0). `battery-life` shows how long the battery still lasts (Kolahal 1.17.0).
- Reminders and hours (Kolahal 1.18.0): `pills` lists today's medicines to tick off, with a reminder and the doses left,
  and `work-hours` clocks you in and out of work and saves a month as a CSV file. `umbrella` says when it rains in the
  next 24 hours, from Open-Meteo.
- `urban` looks up slang on Urban Dictionary: `urban no cap`. Its definitions are written by anyone,
  and some are crude.
- `lend` notes the money you lend to people and what they pay back, each with its day and a remark,
  and shows who owes you what on a page and a widget: `lend 500 Sam train tickets`, `lend back 200
  Sam` (Kolahal 0.5.38).
- `your-day` shows your next events, the next reminder, your to-dos and unread headlines one at a time on a
  widget: a tap turns to the next, and a to-do's button marks it as done (Kolahal 1.12.0).
- `webdav-backup` sends your full backup, the zip of Settings → Backup → Export everything, to a
  WebDAV folder once a day, such as Nextcloud's, ownCloud's or one on a NAS box; `webdav-backup`
  sends it now (Kolahal 1.13.0). The backup has your notes, to-dos, reminders, the log (without
  notifications and calls), settings, and other plugins' data and databases. It doesn't replace a file that this phone
  didn't send, unless you run `webdav-backup replace`.
- `github-backup` keeps the same backup in a private GitHub repository once a day, each one a commit
  with the backup's files in one folder; `github-backup` sends it now (Kolahal 1.13.0). To restore it, Settings →
  Backup → Import a backup takes the file that GitHub's Code → Download ZIP gives. It doesn't replace a backup that this
  phone didn't send, unless you run `github-backup replace`. It refuses a repository that isn't private, and needs a
  fine-grained token with Contents read and write on that repository only.
- `wallhaven` sets a wallpaper from [Wallhaven](https://wallhaven.cc) once a day, from its top list or at
  random, for the words you choose; `wallhaven` sets a new one now (Kolahal 1.13.0). Its page, `gui wallhaven`,
  shows a picture before you set it. It takes only pictures marked safe and needs no account. It can keep a copy of
  each picture in a folder you pick.
- `shaders/<name>/<name>.agsl`: one folder per shader, an effect that Kolahal draws over home. See
  [Shaders](#shaders).
- `scripts/<name>/shaders/<shader>.agsl`: the shaders a plugin brings for its own page and pictures (Kolahal
  1.15.0). They are installed with it, and the Shaders tab doesn't list them.
  [How to make one](CONTRIBUTING.md#a-plugin-that-brings-shaders).
- `scripts/<name>/web/<file>`: the HTML, CSS, JavaScript and SVG a plugin brings for the web cards of its page (Kolahal
  1.15.0). [How to add them](CONTRIBUTING.md#a-plugin-that-brings-web-files).
- `scripts/<name>/modules/<module>.lua` or `.js`: the other code files of a plugin that has several (Kolahal 1.17.0).
  [How to add them](CONTRIBUTING.md#a-plugin-with-several-code-files).
- `scripts/<name>/data/<file>`: the data files a plugin brings, JSON, for its setup (Kolahal 1.28.0).
  [How to add them](CONTRIBUTING.md#a-plugin-with-data-files).
- `scripts/<name>/pictures/<picture>.webp`: pictures of a plugin's pages, widgets and output, which Get plugins shows
  (Kolahal 1.19.0). [How to make them](CONTRIBUTING.md#pictures).
- `index.json`, published at https://mtwabpin.github.io/kolahal-scripts/index.json, lists every
  plugin and shader with its checksum. Kolahal reads it, and checks each file against it before
  installing.

## Shaders

A shader is a small AGSL program that the phone's graphics chip runs over Kolahal's home screen: an old
monitor's scanlines, a glow, rain behind the text. They need Android 13 and Kolahal 0.5.17 or newer.

- **In Kolahal**: Settings → Shaders → Get shaders lists those here, with their code, and installs them.
  `shader get <name>` does the same. Installing one doesn't turn it on.
- **Or by hand**: download the `.agsl` file, then Settings → Shaders → Add shader → Import a file.

Most of them came with Kolahal until 1.16.0: scenes such as `pond`, `koi` and `lighthouse`, weather such as `rain` and
`snowfall`, monitors and paper such as `crt`, `lcd` and `eink`, and one-offs that run for a few seconds, such as `hearts`
and `comet`. An update of Kolahal from 1.15 or older keeps them on the phone. The shader templates stay in the app, under
**Start from a template**.

Six scenes in space are here (Kolahal 1.12.0). All of them move, follow the time of day, and work over the log and as
a live wallpaper:

- `great-wheel`: a machine as large as a solar system. An arm shows the hour, and its star burns as bright as the
  battery is full.
- `caged-star`: a star in a shell of plates and girders, built as far as the battery is full.
- `ring-habitat`: a country on the inside of a ring. The lights of its towns show your screen time today.
- `giant-rings`: a dark planet with its rings lit as far out as the battery is full. Its shadow on them shows the hour.
- `black-hole`: a disc of glowing threads, as full as the battery, with a bright knot for the hour.
- `tether`: a tower from a planet to the stars. Its bright car is as high as the battery is full.

Three planets and some watches are here too (Kolahal 1.12.0), made for the home screen:

- `jupiter`: Jupiter from close by in its own colors. Bands of cloud flow past each other, and the red storm turns.
- `earth`: the Mediterranean and the Nile from space, with city lights at night, as many as the battery is full.
- `earth-india`: India from Sri Lanka to the snow of the Himalaya, with city lights at night, as many as the battery is full.
- `movement`: a watch movement laid open, with a cage that turns once a minute. A small dial tells the time.
- `openwork`: a skeleton watch whose hands show the time. Here and in `movement` the mainspring shows the battery.
- `chronograph`: a chronograph from its works side. It times each minute, and a small dial tells the time.
- `repeater`: a minute repeater. At each minute its racks fall and two hammers strike the time on wire gongs.
- `orrery`: planets of polished stone over a disc of stars, a day in every second, driven by a watch with a dial.
- `three-cages`: three turning cages with a balance each, and a fine chain that runs from a cone to its barrel.

Six double helices are here too (Kolahal 1.12.0):

- `helix-spire`: towers of girders above a sea of cloud. The sun crosses behind them with the hour, and the moon at night.
- `helix-relief`: cut in a stone wall, under one low light that walks round it with the hour.
- `helix-stairwell`: the view along the axis, with lace plates drifting past toward one far light.
- `helix-close`: a lens close to dark strands, with glowing pairs between them. It asks the most of the phone.
- `helix-silk`: fine threads, held tight at the top and coming loose below.
- `helix-stars`: stars and dust, as large as an arm of a galaxy.

`helix-spire` and `helix-relief` are still pictures that change with the hour. The other four turn slowly.

Ten jellyfish and their kin are here (Kolahal 1.12.0):

- `jellyfish`: a sea nettle swims slowly up into the light, its frilled arms and long threads trailing into deep water.
- `moon-jelly`: a moon jelly from below, nearly clear, against the round window of sky that the sea shows from underneath.
- `jelly-bloom`: moon jellies at every depth under the last warm light of the day, near ones clear, far ones pale marks in the haze.
- `jelly-lions-mane`: the widest jellyfish there is from below, its hundreds of hair-thin threads a veil that sinks into the deep.
- `jelly-compass-rose`: a compass jellyfish from straight above, open like a flower, its arms and long tentacles in one slow turn.
- `jelly-two-passing`: two mauve stingers pass each other at night, one close and one farther down, their threads crossing in the moonlight.
- `jelly-atolla`: a crown jelly of the deep sea, seen from above in the dark as blue light runs around its ring.
- `jelly-phantom`: a giant phantom jelly far down in the dark, its four long arms like cloths, found by the one light of a small submersible.
- `crystal-jelly`: a crystal jelly drifts in the dark, clear as glass, with a ring of small green lights along its rim.
- `comb-jelly`: a clear ball in dark water, its eight rows of combs running with rainbow light and two long threads behind it.

More from the sea:

- `siphonophore`: a colony of thousands hangs in the deep as one long glowing spiral, fishing with a curtain of threads.
- `glass-octopus`: an octopus as clear as glass hangs in the deep, only its eyes, its nerves and its gut to be seen.
- `anglerfish`: an anglerfish a thousand meters down, lit by nothing but the lure she carries before her own teeth.
- `sea-angel`: a small clear sea snail rows through cold water on two wings, its insides glowing orange.
- `manta`: a manta ray glides overhead, its pale belly toward you and the bright, broken surface behind it.
- `humpback`: a humpback whale and her calf pass overhead in blue haze, under shafts of light from the surface.
- `shoal`: hundreds of small silver fish turn as one slow wheel in the blue, and flash where the light finds them.
- `cuttlefish`: a cuttlefish hovers at night while dark bands run over its skin, made by thousands of tiny color cells.
- `sea-dragon`: a leafy sea dragon hangs among the kelp, and its leaves of skin sway with the weed.
- `anemone`: a sea anemone seen close, its green arms tipped with glowing pink and bent by a slow swell.
- `nautilus`: a nautilus shell cut in half: chamber after chamber in one spiral, with a light in its heart, turning slowly.
- `fighting-fish`: a small dark blue fish hangs in still water, its red fins like silk many times its size, folding and opening.
- `feather-star`: a feather star holds on to a ledge with small claws and combs the current with twenty red and gold arms.
- `blue-dragon`: a sea slug three centimeters long drifts under the surface of the open sea, silver and blue, its fans of fingers spread.

Life at night, and life from very close:

- `luna-moth`: a luna moth crosses the full moon, which shines through its pale green wings, the long tails trailing after it.
- `firefly-meadow`: fireflies over tall grass after dusk, their flashes running through the field in waves.
- `glowworm-cave`: glowworms on the roof of a river cave, their threads of sticky drops lit blue by their own lamps, and far ones like stars.
- `glowing-mushrooms`: a tuft of mushrooms that shine by themselves on a rotting log, their gills the only light in the wood.
- `queen-of-the-night`: the cactus flower that opens for one night: a bud by day, wide open around midnight, closed again at dawn.
- `owl-eye`: an eagle owl's eye from very close, with the moon in it. The pupil is wide at night and small by day, and now and then it blinks.
- `chameleon`: a chameleon's eye from very close: a turret of small scales, open only at a hole in front, that swings to look somewhere else now and then.
- `dew-web`: a garden spider's web before sunrise, heavy with dew. Every drop shows the dawn upside down.
- `dandelion`: a dandelion clock in front of the low sun, with every hair of its seeds drawn, letting some of them go on the wind.
- `orchid`: a moth orchid in a dark room with a low light behind it: the light comes through the petals and shows their veins.
- `butterfly-wing`: the wing of a blue butterfly from so near that you see its scales, with an eyespot laid in single ones.
- `leaf-veins`: a broad leaf held against the sun, with light in every vein, and at night against the moon. It follows the hour.
- `iris`: an eye's iris from very close, lit low from one side. The pupil is small at noon and wide at night.
- `tree-rings`: the end of a felled trunk from close by, a ring for every year, in low light that rakes over the grain.
- `mycelium`: small mushrooms in the last light of a forest, and under them the net of threads they belong to, which grows down through the day.
- `slime-mold`: a golden slime mold has found its food and joined it by veins, and a slow pulse runs along them.
- `young-fern`: a young fern still rolled up, every leaflet along its stem a small coil of its own, with the light behind it.
- `sundew`: one round leaf of a sundew against the low sun, every red hair on it with a bead of clear glue that holds the light.
- `passion-flower`: a blue passion flower from the front: ten pale petals, a wreath of banded threads and five green stamens.
- `lotus`: a lotus open on still water before sunrise, lit as if from inside, and the whole flower again upside down in the water.

What a microscope shows, drawn as scenes:

- `cell-city`: inside a living cell: folded sheets cradle the open nucleus, and small lights travel out along threads.
- `cell-division`: a cell divides once an hour: its chromosomes gather in the middle and are drawn apart to two bright poles.
- `motor-protein`: a walking protein draws a bubble many times its size along a track inside a cell, one small step after another.
- `neurons`: a forest of nerve cells in mist. Now and then a signal runs down one of them, through its body and out below.
- `bloodstream`: red blood cells tumble slowly past through a small vessel, out of the dark and into the light.
- `heart-fibers`: the wall of a heart from close by: strands of muscle in layers, and a slow wave that tightens them as it goes by.
- `virus`: a single adenovirus turns in light from the side, its shell of small blocks and its twelve fibers half in shadow.
- `diatoms`: algae in shells of glass, lit from behind: a large wheel of ribs and pores, and smaller ones that drift far off.
- `radiolarian`: the glass skeleton of a plankton cell: three lattice spheres one within the other, turning slowly in the light.
- `volvox`: a hollow ball of some two thousand green cells rolls slowly through pond water, with its daughters inside it.
- `water-flea`: a water flea as clear as glass, its heart beating, its legs combing the water, eggs ripening in its back.
- `bell-animals`: seven clear bells sway on thin stalks with hairs beating at their mouths; now and then one takes fright and coils up.
- `star-alga`: a single green cell cut into a star of lobes, two halves that mirror each other, turning in still water.

Two for Christmas:

- `night-pine`: a tall fir on a snowy ridge, small warm lights in its branches and snow falling slowly around it.
- `snowed-in`: a small village deep in snow under a mountain, with warm windows, a thread of smoke and light lying on the
  snow. More windows are lit as the evening goes on.

And a room (Kolahal 1.12.0):

- `little-room`: a desk by a window. Each open todo is a sheet of paper on it, the candle is as tall as the battery is full,
  and the lamp is lit while the phone charges. The sky, the light and the wall clock follow the hour.

Each one describes itself in its first lines:

```glsl
// @name Tint
// @description A little of the accent color over everything
// @author your GitHub name
// @version 1.0
// @license MIT
// @requires 0.5.17
// @tags color, subtle
```

Add `// @animated` to one that moves, and a `// @param` line for each thing people can change.
[Writing a shader](https://mtwabpin.github.io/kolahal/scripting/shaders/#writing-one) explains the rest.
A shader has one input, `content`: no images, no files and no network. Kolahal turns one off that is
too slow for the phone.

## Branches

- `main` holds the plugins and shaders for the newest Kolahal that is released. Its list is the
  one above, which Kolahal reads when there is no list for its own version. Kolahal 0.5.16 and older
  read only this one.
- A branch named after a Kolahal version, such as `0.5.17`, holds them for that version. Its list is
  published as `https://mtwabpin.github.io/kolahal-scripts/0.5.17/index.json`, with its files
  beside it, and that Kolahal reads it first.
- Plugins and shaders for the next Kolahal go on its branch at once, so they are published before
  it is released. What is merged into `main` meanwhile is merged into that branch too, so its list
  has it as well. The branch is merged into `main` when that Kolahal is released, and stays, for
  fixes to the plugins of that version.

## Keeping your own plugins

You can also keep plugins in a repository of your own, and add and update them whenever you like:
nobody needs to merge them here. Start from
[kolahal-scripts-template](https://github.com/mtwabpin/kolahal-scripts-template) (**Use this template**):
it has the same checks and publishes its own list. Then add it in Kolahal under
**Plugins → Get plugins → Sources** (Kolahal 0.5.15 or newer).

## Sharing a plugin

See [CONTRIBUTING.md](CONTRIBUTING.md): add your plugin in its own folder and open a pull request.
Every pull request is checked automatically, then read by a person before it is merged.

To write one, start with the [scripting guide](https://mtwabpin.github.io/kolahal/scripting/overview/)
and the [API](https://mtwabpin.github.io/kolahal/scripting/api/).
The [Plugin check](https://mtwabpin.github.io/kolahal/tools/script-check/) checks a plugin in your browser,
by this repository's rules, before you open the pull request.

## License

Every plugin and shader here is shared under the [MIT license](LICENSE).
