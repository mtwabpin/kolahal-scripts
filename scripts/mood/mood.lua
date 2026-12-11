-- mood.lua — one mood a day, from awful to great, in its color, over a dot for each of the last 30 days, and a month at a time in the log. No network.
-- @command
-- @desc Today's mood in its color, over a dot for each of the last 30 days: a widget, long-press it to pick a mood. mood month shows a month in the log
-- @usage [awful|bad|okay|good|great|<1-5>|next|clear|month [YYYY-MM]]
-- @title Daily mood
-- @icon mood
-- @author Kolahal
-- @version 1.2
-- @widget chart 2x2
-- @tags mood, diary, chart
-- @requires 0.5.33
--
-- Usage:
--   mood                        today's mood and the last 7 days
--   mood good                   set today's mood: awful, bad, okay, good or great
--   mood 4                      the same by number, from 1 (awful) to 5 (great)
--   mood next                   one level down, as a tap on the widget does
--   mood clear                  take today's mood away
--   mood month                  this month in the log: a square a day in its mood's color
--   mood month 2026-11          another month; the buttons under it go to the month before and after
--
-- Its widget, once you placed it on the widgets page, shows today's mood large, over a dot for
-- each of the last 30 days: the better the mood, the larger the dot. A day with no mood is the
-- smallest dot of all. The card takes the color of today's mood, unless you chose a color for it.
-- A tap on the widget moves today's mood one level down, from great to awful and round to great
-- again, so the first tap of a day sets it to great. A long-press on the widget shows a menu of the
-- five moods, from great to awful: a tap on one sets it at once. mood clear takes it away.
-- Its content is old at midnight, so the widgets page runs it again when it next shows the card:
-- the new day starts with no mood.
--
-- mood month writes a month as a grid, Monday first: a square a day in its mood's color, two dots
-- for a day with no mood, and today in brackets. Under it, how many days had each mood, how many
-- days of the month have one, and the streak: the days in a row with a mood up to today (or up to
-- yesterday, while today has none yet).
--
-- Every day with a mood is kept in its own store, and every widget of it shows the same days. It
-- needs no access.

-- What started this run: the widgets page ("widget"), a tap or a button ("action"), or you (nil).
local started = event and event.name

-- The days its widget shows.
local DAYS = 30
-- The five levels, from 1 to 5.
local WORDS = { "Awful", "Bad", "Okay", "Good", "Great" }
-- The color of each level, by its role in the theme (the names fmt.color and a card's color take),
-- so every theme gives the colors and they follow a change of theme. Five roles that stay apart in
-- rose-pine, its light version and the other themes: bad and warn for the low moods, muted for okay,
-- text for good and good for great. Info is left out: in rose-pine it is close to good (both
-- blue-green, the light version most of all), and accent is the same green as good in green.
local ROLES = { "bad", "warn", "muted", "text", "good" }

-- The day that was `back` days before today, as "2026-11-14". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end
-- A day as the other scripts write it: "5 Nov".
local function dayMonth(back) return tonumber(os.date("%d", noon(back))) .. " " .. os.date("%b", noon(back)) end
-- The day `n` days after `date` ("2026-11-14").
local function after(date, n)
  local y, m, d = date:match("^(%d+)-(%d+)-(%d+)$")
  return os.date("%Y-%m-%d", os.time({ year = tonumber(y), month = tonumber(m), day = tonumber(d) + n, hour = 12 }))
end

-- The moods, kept as one digit a day from the first day with one: "2026-11-20:4020005", where 0 is a
-- day with no mood. About 365 bytes a year, so every day is kept.
local moods = {}
local start, digits = (store.get("history") or ""):match("^(%d+%-%d+%-%d+):(%d*)$")
if start then
  local d = start
  for i = 1, #digits do
    local n = tonumber(digits:sub(i, i))
    if n >= 1 and n <= 5 then moods[d] = n end
    d = after(d, 1)
  end
end
-- Up to 1.1 it kept the last 30 days as "2026-11-20=4 2026-11-21=2". They are read once and kept
-- as above.
local old = store.get("days")
for d, n in (old or ""):gmatch("(%d+%-%d+%-%d+)=(%d)") do moods[d] = moods[d] or tonumber(n) end

-- Keeps every day with a mood, from the first to the last.
local function save()
  local first, last
  for d in pairs(moods) do
    if not first or d < first then first = d end
    if not last or d > last then last = d end
  end
  local out, d = {}, first
  while d and d <= last do
    out[#out + 1] = tostring(moods[d] or 0)
    d = after(d, 1)
  end
  store.set("history", first and (first .. ":" .. table.concat(out)) or nil)
  store.set("days", nil)
end

-- What to do: a level to set (1 to 5), "next", "clear", "month", or nothing.
local word = ((args or {})[1] or ""):lower()
local level
if word ~= "" and word ~= "next" and word ~= "clear" and word ~= "month" then
  level = tonumber(word)
  for i, w in ipairs(WORDS) do if w:lower() == word then level = i end end
  if not level or level < 1 or level > 5 or level ~= math.floor(level) then
    return log(fmt.color("muted", "Usage: mood [<1-5>|<word>|clear|month [YYYY-MM]]"), "Words: awful, bad, okay, good, great")
  end
end

local before = moods[day(0)]
if word == "next" then
  -- One level down, and from awful round to great. With no mood yet, great: the moods of most
  -- days are then one or two taps away.
  moods[day(0)] = before and ((before - 2) % 5 + 1) or 5
elseif word == "clear" then
  moods[day(0)] = nil
elseif level then
  moods[day(0)] = level
end
local mood = moods[day(0)]
if mood ~= before or old then save() end

-- The days in a row with a mood, up to today, or up to yesterday while today has none yet.
local function streak()
  local back, n = moods[day(0)] and 0 or 1, 0
  while moods[day(back)] do back, n = back + 1, n + 1 end
  return n
end

-- mood month [YYYY-MM]: the month as a grid in the log, typed or from its buttons. Each cell is two
-- characters with a space before it: a square in its mood's color, two dots (dim, as the body is)
-- for a day with no mood, and nothing for a day still to come. Brackets take the spaces around
-- today. The terminal font (mono) keeps the columns in line.
if word == "month" then
  local y, m = now.year, now.month
  local which = (args or {})[2]
  if which then
    local yy, mm = tostring(which):match("^(%d%d%d%d)%-(%d%d?)$")
    if not yy or tonumber(mm) < 1 or tonumber(mm) > 12 then
      return log(fmt.color("muted", "Usage: mood month [YYYY-MM]"), "Such as 'mood month " .. os.date("%Y-%m") .. "'")
    end
    y, m = tonumber(yy), tonumber(mm)
  end
  local first = os.time({ year = y, month = m, day = 1, hour = 12 })
  local length = tonumber(os.date("%d", os.time({ year = y, month = m + 1, day = 0, hour = 12 })))
  -- The empty cells before the 1st: Monday is the first column.
  local lead = (tonumber(os.date("%w", first)) + 6) % 7
  local today = day(0)

  local cells = {}
  for _ = 1, lead do cells[#cells + 1] = { text = "  " } end
  local count, set, past = { 0, 0, 0, 0, 0 }, 0, 0
  for dd = 1, length do
    local date = string.format("%04d-%02d-%02d", y, m, dd)
    local n = moods[date]
    local text
    if date > today then
      text = "  "
    elseif n then
      text, set, count[n] = fmt.color(ROLES[n], "██"), set + 1, count[n] + 1
    else
      text = "··"
    end
    if date <= today then past = past + 1 end
    cells[#cells + 1] = { text = text, today = date == today, past = date <= today }
  end

  -- A week with no day up to today (the rest of this month, a month to come) is left out.
  local rows = { " M  T  W  T  F  S  S" }
  for i = 1, #cells, 7 do
    local row, wasToday, shown = {}, false, false
    for j = i, math.min(i + 6, #cells) do
      local c = cells[j]
      row[#row + 1] = (c.today and fmt.color("text", "[")) or (wasToday and fmt.color("text", "]")) or " "
      row[#row + 1] = c.text
      wasToday, shown = c.today, shown or c.past
    end
    if wasToday then row[#row + 1] = fmt.color("text", "]") end
    if shown then rows[#rows + 1] = (table.concat(row):gsub(" +$", "")) end
  end

  -- How many days had each mood, great first, each in its color.
  local counts = {}
  for i = 5, 1, -1 do counts[#counts + 1] = fmt.color(ROLES[i], WORDS[i]:lower() .. " " .. count[i]) end
  local summary = past == 0 and "No days of it yet"
    or (set .. " of " .. past .. " days set, streak " .. streak())

  -- A button for the month before, and one for the month after, up to this month.
  local function month(n) return os.time({ year = y, month = m + n, day = 1, hour = 12 }) end
  local actions = { { label = "‹ " .. os.date("%B", month(-1)), args = "month " .. os.date("%Y-%m", month(-1)) } }
  if os.date("%Y-%m", month(1)) <= os.date("%Y-%m") then
    actions[#actions + 1] = { label = os.date("%B", month(1)) .. " ›", args = "month " .. os.date("%Y-%m", month(1)) }
  end

  log(os.date("%B %Y", first), table.concat(rows, "\n"), { mono = "1" })
  return log(table.concat(counts, "  "), summary, { actions = actions })
end

-- How many days of the last 30 have a mood, and the mood most of them had (the better one on a tie).
local set, count = 0, { 0, 0, 0, 0, 0 }
for back = DAYS - 1, 0, -1 do
  local m = moods[day(back)]
  if m then set, count[m] = set + 1, count[m] + 1 end
end
local most
for i = 5, 1, -1 do if count[i] > 0 and (not most or count[i] > count[most]) then most = i end end

-- Its widget: today's mood large, over a dot for each of the last 30 days, the oldest first. A dot's
-- size follows its number on the scale from min to max. A day with a mood is its level plus 1 (2
-- for awful, 6 for great) and a day without one is 0, below the scale: the smallest dot, smaller
-- than awful's. The plus 1 keeps the days from being all 0 and 1, which Kolahal draws as a habit's
-- days done and missed. With no mood in 30 days every day is 0, and Kolahal draws a ring a day:
-- an empty calendar. The summary is what a screen reader says for the dots.
-- The card is in today's mood's color (a color chosen for the card on its settings page wins); the
-- dots are in the card's color too. With no mood today, the card keeps the theme's accent.
-- A tap runs this script again with "next". A long-press shows a menu of the five moods, great
-- first as the taps go, and each runs it with that mood's word. Each widget's content is old at
-- midnight, so the widgets page runs it for the new day as soon as it is seen.
if widget then
  local points = {}
  for back = DAYS - 1, 0, -1 do points[#points + 1] = moods[day(back)] and moods[day(back)] + 1 or 0 end
  local summary
  if set == 0 then
    summary = "No mood set in the last " .. DAYS .. " days."
  else
    -- "Mostly" only says something over a few days.
    summary = "Mood on " .. set .. " of the last " .. DAYS .. " days"
      .. (set >= 3 and (", mostly " .. WORDS[most]:lower()) or "")
      .. "; today " .. (mood and WORDS[mood]:lower() or "not set") .. "."
  end
  local menu = {}
  for i = 5, 1, -1 do menu[#menu + 1] = { label = WORDS[i], args = WORDS[i]:lower() } end
  local midnight = os.time({ year = now.year, month = now.month, day = now.day + 1, hour = 0 })
  widget.show{
    title = "Mood", icon = "heart",
    color = mood and ROLES[mood] or nil,
    style = "dots",
    points = points,
    min = 1, max = 6,
    value = mood and WORDS[mood] or "Not set",
    label = mood and "Today, tap to change" or "Tap to set today's mood",
    labels = { dayMonth(DAYS - 1), "Today" },
    summary = summary,
    tap = { args = "next", label = "Change today's mood" },
    menu = menu,
    -- A change on another card, or typed, fills only that card or the first one. So the content
    -- is old after 15 minutes, and at midnight at the latest: this card shows the change then.
    staleAfter = math.max(60, math.min(900, midnight - os.time())),
  }
end

-- A run by hand, also mood good and mood clear typed: today's mood, then a bar for each of the last
-- 7 days. A run for the widgets page or for a tap logs nothing.
if started == nil then
  if word == "clear" then return log(before and "Took today's mood away" or "No mood set today") end
  if set == 0 then
    return log("No mood yet", "'mood good' sets today's", { copy = "mood good" })
  end
  local week = {}
  for back = 6, 0, -1 do
    local m = moods[day(back)]
    week[#week + 1] = { back == 0 and "Today" or os.date("%a", noon(back)), m or 0, m and WORDS[m] or "Not set" }
  end
  log(mood and ("Today's mood: " .. WORDS[mood]) or "No mood set today", fmt.bars(week, { max = 5 }))
end
