-- mood.lua — one mood a day, from awful to great, over a dot for each of the last 30 days. No network.
-- @command
-- @desc Today's mood, over a dot for each of the last 30 days: a widget, long-press it to pick a mood. mood [1-5|awful|bad|okay|good|great|clear]
-- @usage [awful|bad|okay|good|great|<1-5>|next|clear]
-- @title Daily mood
-- @icon mood
-- @author Kolahal
-- @version 1.1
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
--
-- Its widget, once you placed it on the widgets page, shows today's mood large, over a dot for
-- each of the last 30 days: the better the mood, the larger the dot. A day with no mood is the
-- smallest dot of all. A tap on the widget moves today's mood one level down, from great to awful
-- and round to great again, so the first tap of a day sets it to great. A long-press on the widget
-- shows a menu of the five moods, from great to awful: a tap on one sets it at once. mood clear
-- takes it away.
-- Its content is old at midnight, so the widgets page runs it again when it next shows the card:
-- the new day starts with no mood.
--
-- The last 30 days are kept in its own store, and every widget of it shows the same days. It needs
-- no access.

-- What started this run: the widgets page ("widget"), a tap ("action"), or you (nil).
local started = event and event.name

-- The days its widget shows, and the days it keeps.
local DAYS = 30
-- The five levels, from 1 to 5.
local WORDS = { "Awful", "Bad", "Okay", "Good", "Great" }

-- The day that was `back` days before today, as "2026-11-14". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end
-- A day as the other scripts write it: "5 Nov".
local function dayMonth(back) return tonumber(os.date("%d", noon(back))) .. " " .. os.date("%b", noon(back)) end

-- The moods, kept as one text: "2026-11-20=4 2026-11-21=2". A day that isn't there has no mood.
local moods = {}
for d, n in (store.get("days") or ""):gmatch("(%d+%-%d+%-%d+)=(%d)") do moods[d] = tonumber(n) end

-- What to do: a level to set (1 to 5), "next", "clear", or nothing.
local word = ((args or {})[1] or ""):lower()
local level
if word ~= "" and word ~= "next" and word ~= "clear" then
  level = tonumber(word)
  for i, w in ipairs(WORDS) do if w:lower() == word then level = i end end
  if not level or level < 1 or level > 5 or level ~= math.floor(level) then
    return log(fmt.color("muted", "Usage: mood [<1-5>|<word>|clear]"), "Words: awful, bad, okay, good, great")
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

-- Only the last 30 days are kept: an older day shows nowhere.
if mood ~= before then
  local keep = {}
  for back = DAYS - 1, 0, -1 do
    if moods[day(back)] then keep[#keep + 1] = day(back) .. "=" .. moods[day(back)] end
  end
  store.set("days", #keep > 0 and table.concat(keep, " ") or nil)
end

-- How many days of the 30 have a mood, and the mood most of them had (the better one on a tie).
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
-- A tap runs this script again with "next". A long-press shows a menu of the five moods, great
-- first as the taps go, and each runs it with that mood's word. Each widget's content is old at midnight, so the
-- widgets page runs it for the new day as soon as it is seen.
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
