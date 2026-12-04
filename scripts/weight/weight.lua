-- weight.lua — your weight over the last 8 weeks as a line, with the change and a goal. No network.
-- @command
-- @desc Your weight over the last 8 weeks, with the change since the first entry: a widget. weight [<number>|undo]
-- @usage [<weight>|undo]
-- @title Weight trend
-- @icon monitor_weight
-- @author Kolahal
-- @version 1.0
-- @widget chart 2x2
-- @option unit kg|lb The unit you weigh in
-- @option goal "" The weight you aim for, in that unit; empty for none
-- @tags weight, health, chart
-- @requires 0.5.32
--
-- Usage:
--   weight                      the last entries, newest first
--   weight 78.4                 save today's weight; a second one today replaces the first
--   weight undo                 take the newest entry away
--
-- Its widget, once you placed it on the widgets page, shows the newest weight large, over a line
-- through your entries of the last 8 weeks, and the change since the first of them. With a goal
-- set, the goal is a dashed line across. A tap on it logs the last entries and turns home to the
-- log. Before the first entry, it says what to type.
--
-- Its options: unit (kg or lb) and goal (a weight in that unit, or empty for none). Each entry
-- keeps the unit it was typed in, so a change of unit converts the old ones. The last 8 weeks are
-- kept in its own store, one entry a day. It needs no access.

-- What started this run: the widgets page ("widget"), a tap ("action"), or you (nil).
local started = event and event.name

-- The days its widget shows, and the days it keeps: 8 weeks. A chart keeps 60 points, so one entry
-- a day always fits.
local DAYS = 56
local KG_PER_LB = 0.45359237

-- The day that was `back` days before today, as "2026-11-14". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end
local today, oldest = day(0), day(DAYS - 1)

-- "2026-10-02" as the other scripts write a day: "2 Oct"; today is "Today".
local function dayMonth(d)
  if d == today then return "Today" end
  local y, m, dd = d:match("^(%d+)-(%d+)-(%d+)$")
  local t = os.time({ year = tonumber(y), month = tonumber(m), day = tonumber(dd), hour = 12 })
  return tonumber(dd) .. " " .. os.date("%b", t)
end

local function trim(s) return ((s or ""):gsub("^%s+", ""):gsub("%s+$", "")) end
-- A number as typed: 78.4, or 78,4 where a comma is the decimal mark. Nil for anything else.
local function number(s)
  s = trim(s):gsub(",", ".")
  if not s:match("^%d+%.?%d*$") then return nil end
  return tonumber(s)
end

-- The unit to show, from its option, and the goal in it (nil for none or a word).
local unit = trim(options.unit) == "lb" and "lb" or "kg"
local goal = number(options.goal)
if goal and goal <= 0 then goal = nil end

-- The entries, the oldest first, kept as one text: "2026-10-02=81.2kg 2026-10-03=81.0kg". Each
-- keeps the unit it was typed in. Days before the 8 weeks are left out.
local entries, dropped = {}, false
for d, v, u in (store.get("entries") or ""):gmatch("(%d+%-%d+%-%d+)=([%d.]+)(%a+)") do
  if d >= oldest and tonumber(v) then
    entries[#entries + 1] = { day = d, value = tonumber(v), unit = u }
  else
    dropped = true
  end
end
table.sort(entries, function(a, b) return a.day < b.day end)
local function save()
  local parts = {}
  for i, e in ipairs(entries) do parts[i] = e.day .. "=" .. e.value .. e.unit end
  store.set("entries", #parts > 0 and table.concat(parts, " ") or nil)
end
-- An entry older than the 8 weeks shows nowhere, so it isn't kept.
if dropped then save() end

-- An entry's weight in the unit shown, to one decimal.
local function inUnit(e)
  local v = e.value
  if e.unit ~= unit then v = (unit == "lb") and v / KG_PER_LB or v * KG_PER_LB end
  return math.floor(v * 10 + 0.5) / 10
end
-- "78.4 kg"; a goal of 76 is "76".
local function weightText(v) return string.format("%.1f", v) .. " " .. unit end
local function short(v) return (string.format("%.1f", v):gsub("%.0$", "")) end
-- The change from the first entry to the newest: "-2.8 kg since 2 Oct", "No change since 2 Oct".
local function changeText()
  local first, last = entries[1], entries[#entries]
  local change = inUnit(last) - inUnit(first)
  if math.abs(change) < 0.05 then return "No change since " .. dayMonth(first.day) end
  return string.format("%+.1f", change) .. " " .. unit .. " since " .. dayMonth(first.day)
end

-- Its widget: the newest weight large, over a line through the entries, the oldest first, with the
-- first entry's day and the newest's at its ends. A goal is a dashed line: the chart's scale takes
-- it in. The summary is what a screen reader says for the line. A tap logs the entries.
-- The widget is old at midnight, when "Today" under the newest entry is no longer true.
local function fillWidget()
  if not widget then return end
  local midnight = os.time({ year = now.year, month = now.month, day = now.day + 1, hour = 0 })
  local card = {
    title = "Weight", icon = "monitor_weight",
    style = "line",
    goal = goal and { value = goal, label = "Goal " .. short(goal) } or nil,
    tap = { args = "", page = "log", label = "Show the entries" },
    -- A change on another card, or typed, fills only that card or the first one. So the content
    -- is old after 15 minutes, and at midnight at the latest: this card shows the change then.
    staleAfter = math.max(60, math.min(900, midnight - os.time())),
  }
  if #entries == 0 then
    card.points = {}
    card.value = "No entries"
    card.label = "Type weight 78.4 to start"
    card.summary = "No weight saved yet." .. (goal and (" Goal " .. short(goal) .. ".") or "")
    return widget.show(card)
  end
  local points = {}
  for i, e in ipairs(entries) do points[i] = inUnit(e) end
  local first, last = entries[1], entries[#entries]
  card.points = points
  card.value = weightText(inUnit(last))
  local name = unit == "lb" and " pounds" or " kilograms"
  local goalWords = goal and ("; goal " .. short(goal)) or ""
  if #entries == 1 then
    -- One entry: no change yet, and no line to label.
    card.label = "First entry, " .. (first.day == today and "today" or dayMonth(first.day))
    card.summary = "Weight " .. short(inUnit(last)) .. name .. ", the first entry" .. goalWords .. "."
    return widget.show(card)
  end
  card.label = changeText()
  card.labels = { dayMonth(first.day), dayMonth(last.day) }
  local went = inUnit(last) - inUnit(first)
  local trend = math.abs(went) < 0.05 and ("Weight stayed at " .. short(inUnit(last)) .. name)
    or ("Weight " .. (went < 0 and "fell" or "rose") .. " from " .. short(inUnit(first)) .. " to "
      .. short(inUnit(last)) .. name)
  card.summary = trend .. " since " .. dayMonth(first.day) .. goalWords .. "."
  widget.show(card)
end

-- The last entries in the log, the newest first, with the change from the entry before each.
local function logEntries()
  if #entries == 0 then
    return log("No weight saved yet", "'weight 78.4' saves today's", { copy = "weight 78.4" })
  end
  local rows = { { "Day", "Weight", "Change" } }
  for i = #entries, math.max(1, #entries - 9), -1 do
    local e, before = entries[i], entries[i - 1]
    local change = before and string.format("%+.1f", inUnit(e) - inUnit(before)) or ""
    rows[#rows + 1] = { dayMonth(e.day), weightText(inUnit(e)), change }
  end
  local stats = { { weightText(inUnit(entries[#entries])), dayMonth(entries[#entries].day) } }
  if #entries > 1 then stats[2] = { (changeText():match("^(%S+ %a+)")), "since " .. dayMonth(entries[1].day) } end
  if goal then stats[#stats + 1] = { short(goal) .. " " .. unit, "Goal" } end
  log("Weight", fmt.stats(stats) .. "\n" .. fmt.table(rows, { header = true, align = "lrr" }))
end

local word = trim(argline)

if word == "undo" then
  local gone = table.remove(entries)
  if gone then save() end
  fillWidget()
  if not gone then return log("No entry to take away") end
  if gone.day == today then return log("Took away today's " .. weightText(inUnit(gone))) end
  return log("Took away " .. weightText(inUnit(gone)) .. " from " .. dayMonth(gone.day))
end

if word ~= "" then
  local v = number(word)
  -- A weight in kilograms or pounds is under 1,000.
  if not v or v <= 0 or v >= 1000 then
    return log(fmt.color("muted", "Usage: weight [<number>|undo]"), "Such as weight 78.4")
  end
  local replaced
  if #entries > 0 and entries[#entries].day == today then replaced = table.remove(entries) end
  -- Entries keep the unit they were typed in; one tenth is as fine as a scale shows.
  entries[#entries + 1] = { day = today, value = math.floor(v * 10 + 0.5) / 10, unit = unit }
  save()
  fillWidget()
  local hints = {}
  if replaced then hints[#hints + 1] = "It replaces today's " .. weightText(inUnit(replaced)) end
  if #entries > 1 then hints[#hints + 1] = changeText() end
  return log("Saved " .. weightText(inUnit(entries[#entries])),
    #hints > 0 and table.concat(hints, "\n") or nil)
end

-- No words: the entries, from a run by hand or a tap on the widget. A run for the widgets page
-- fills the widget and logs nothing.
fillWidget()
if started == nil or started == "action" then logEntries() end
