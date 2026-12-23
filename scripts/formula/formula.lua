-- formula.lua: formulas you understand by moving them. The first is the sine wave. No network, no permissions.
-- @command
-- @desc Formulas you understand by moving them. The first is the sine wave: a turning point draws it, and three sliders change it
-- @usage [sine]
-- @title Formulas
-- @icon function
-- @author Kolahal
-- @version 1.0
-- @page
-- @web lesson.css, lesson.js, sine.html, sine-rules.js, sine.js
-- @tags formula, math, physics, learning, sine, wave, school
-- @requires 1.15.0
--
-- Usage:
--   gui formula        the lesson on its page
--   formula            the formula and its letters in the log
--
-- Each lesson is a web card: its own web files, on top of lesson.css and lesson.js, which all lessons
-- share. To add one, put its files in web/, name them on the @web line and add an entry to LESSONS.

local LESSONS = {
  {
    id = "sine", title = "Sine wave", file = "sine.html",
    formula = "y = A sin(2πft + φ)",
    alt = "y = A sin(2πft + φ). A point goes round a circle, and its height at each moment draws a wave. "
      .. "Three sliders change the wave.",
    -- The colors are those of the letters in the lesson.
    letters = {
      { "y", "The height of the point, above or below the middle" },
      { fmt.color("warn", "A"), "Amplitude: how far the wave goes up and down" },
      { "sin", "Sine: the height of a point on a circle of radius 1, at an angle" },
      { "2π", "One whole turn in radians, the same as 360°" },
      { fmt.color("info", "f"), "Frequency: the turns in one second, in hertz (Hz)" },
      { fmt.color("muted", "t"), "Time, in seconds" },
      { fmt.color("bad", "φ"), "Phase: the angle at which the point starts" },
    },
  },
}

local asked = (args and args[1] or LESSONS[1].id):lower()
local lesson
for _, l in ipairs(LESSONS) do
  if l.id == asked then lesson = l end
end
if not lesson then
  local ids = {}
  for i, l in ipairs(LESSONS) do ids[i] = l.id end
  return log("There is no formula called " .. asked, "Formulas: " .. table.concat(ids, ", "))
end

local shown = page.show{
  title = "Formulas",
  subtitle = lesson.title,
  cards = {
    { kind = "web", file = lesson.file, alt = lesson.alt },
    { kind = "table", title = "What the letters mean", rows = lesson.letters, strong = 1 },
  },
  staleAfter = 604800, -- a lesson doesn't get old
}
if not shown then
  log(lesson.title .. ": " .. lesson.formula, fmt.table(lesson.letters))
end
