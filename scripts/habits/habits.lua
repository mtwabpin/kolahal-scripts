-- habits.lua — a checklist of today's habits, each with its streak in days. No network.
-- @command
-- @desc Today's habits as a checklist, each with its streak: a widget. habits [add <name>|rm <n>|done <n>|undo <n>]
-- @usage [add <name>|rm <n>|done <n>|undo <n>]
-- @title Today's habits
-- @icon checklist
-- @author Kolahal
-- @version 1.0
-- @widget list 4x2
-- @at 00:01
-- @tags habit, streak, checklist
-- @requires 0.5.32
--
-- Usage:
--   habits                      the habits, ticked or not today, with their streaks
--   habits add Floss            add a habit at the end of the list
--   habits rm 2                 remove habit #2, with its streak
--   habits done 2               tick habit #2 for today
--   habits undo 2               take today's tick from habit #2 away
--
-- Its widget, once you placed it on the widgets page, shows a row for each habit: a checkbox, its
-- name and its streak, the days in a row that you did it. A tap on a row ticks it for today, and a
-- second tap takes the tick away, as habits done and habits undo do. At midnight the ticks clear.
-- A streak carries on while today is still open, and ends when a whole day goes by without a tick.
-- Once every habit is ticked, the widget is in the theme's good colour. It runs a minute after
-- midnight, so the widget starts the new day with no ticks.
--
-- The habits are kept in its own store, and every widget of it shows the same list. It needs no
-- access. For one habit with a dot for each day, the habit script does that.

-- What started this run: its daily time ("at"), the widgets page ("widget"), a tap ("action"), or you (nil).
local started = event and event.name
-- Its daily time only starts the widget's new day. With no widget placed, there is nothing to do.
if started == "at" and not (widget and allowed("widget")) then return end

-- A list card keeps 12 rows: more habits than that would not show.
local MAX = 12

-- The day that was `back` days before today, as "2026-11-14". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end
local today, yesterday = day(0), day(1)

-- The habits, in the order they were added: { name, last, run }. `last` is the last day ticked, and
-- `run` the days in a row up to it. That is all a streak needs, so no list of days is kept.
local function load()
  local ok, list = pcall(json.decode, store.get("habits") or "[]")
  if not ok or type(list) ~= "table" then return {} end
  local kept = {}
  for _, h in ipairs(list) do
    if type(h) == "table" and type(h.name) == "string" then
      kept[#kept + 1] = { name = h.name, last = h.last, run = tonumber(h.run) or 0 }
    end
  end
  return kept
end
local function save(list) store.set("habits", #list > 0 and json.encode(list) or nil) end

local function isDone(h) return h.last == today end

-- The streak, as the habit script counts it: the days in a row, up to today. While today is still
-- open, it counts up to yesterday. A day missed before that ends it.
local function streak(h)
  if h.last == today or h.last == yesterday then return h.run end
  return 0
end

-- Ticks today. A tick the day after the last one carries the streak on; after a gap it starts at 1.
local function tick(h)
  if isDone(h) then return false end
  h.run = (h.last == yesterday) and h.run + 1 or 1
  h.last = today
  return true
end

-- Takes today's tick away: the streak is again what it was before the tick. A streak of 1 came
-- from a tick after a gap, so nothing before today is part of it.
local function untick(h)
  if not isDone(h) then return false end
  if h.run > 1 then h.run, h.last = h.run - 1, yesterday else h.run, h.last = 0, nil end
  return true
end

local function days(n) return n == 1 and "1 day" or (n .. " days") end
local function trim(s) return ((s or ""):gsub("^%s+", ""):gsub("%s+$", "")) end

local list = load()

-- Its widget: a row for each habit, with its checkbox, and its streak at the end. A tap on a row
-- runs this script again with "done 2", or "undo 2" once it is ticked, so a tap by mistake is taken
-- back by a second one. Only the first widget gets the run at 00:01; each widget's content is old
-- at midnight, so the widgets page runs it for the new day as soon as it is seen.
local function fillWidget()
  if not widget then return end
  local rows, ticked = {}, 0
  for i, h in ipairs(list) do
    local done = isDone(h)
    if done then ticked = ticked + 1 end
    rows[i] = {
      title = h.name, trailing = days(streak(h)), done = done,
      tap = done and { args = "undo " .. i, label = "Undo" } or { args = "done " .. i, label = "Done today" },
    }
  end
  local midnight = os.time({ year = now.year, month = now.month, day = now.day + 1, hour = 0 })
  widget.show{
    title = #list > 0 and ("Today · " .. ticked .. " of " .. #list) or "Today",
    icon = "check",
    color = (#list > 0 and ticked == #list) and "good" or nil,
    items = rows,
    empty = "Type habits add Floss to add a habit",
    -- A change on another card, or typed, fills only that card or the first one. So the content
    -- is old after 15 minutes, and at midnight at the latest: this card shows the change then.
    staleAfter = math.max(60, math.min(900, midnight - os.time())),
  }
end

-- The list in the log: a row for each habit, its number the one rm, done and undo take.
local function logList()
  if #list == 0 then
    return log("No habits yet", "'habits add Floss' adds one", { copy = "habits add Floss" })
  end
  local rows, ticked = { { "#", "Habit", "Today", "Streak" } }, 0
  for i, h in ipairs(list) do
    if isDone(h) then ticked = ticked + 1 end
    rows[#rows + 1] = {
      tostring(i), h.name, isDone(h) and fmt.color("good", "✓") or fmt.color("muted", "·"), days(streak(h)),
    }
  end
  log("Habits: " .. ticked .. " of " .. #list .. " done today", fmt.table(rows, { header = true, align = "rllr" }))
end

local function usage()
  log(fmt.color("muted", "Usage: habits [add|rm|done|undo]"), "habits add <name>\nhabits rm|done|undo <n>")
end

-- The habit that `rest` numbers, or nil after logging that there is none (a tap logs nothing).
local function numbered(rest)
  local n = tonumber(rest)
  if n and list[n] then return list[n], n end
  if started == nil then
    log("No habit #" .. (rest ~= "" and rest or "?"), "'habits' lists them", { copy = "habits" })
  end
  return nil
end

local cmd, rest = (argline or ""):match("^%s*(%S*)%s*(.-)%s*$")

if cmd == "add" then
  local name = trim(rest)
  if name == "" then return usage() end
  if #list >= MAX then
    return log("There are " .. MAX .. " habits already", "A card shows " .. MAX .. " at most\n'habits rm <n>' removes one")
  end
  for i, h in ipairs(list) do
    if h.name:lower() == name:lower() then return log(h.name .. " is already #" .. i) end
  end
  list[#list + 1] = { name = name, run = 0 }
  save(list)
  fillWidget()
  local n = #list
  return log("Added " .. name .. " as #" .. n, "'habits done " .. n .. "' ticks it today", { copy = "habits done " .. n })
end

if cmd == "rm" then
  local h, n = numbered(rest)
  if not h then return end
  table.remove(list, n)
  save(list)
  fillWidget()
  local was = streak(h)
  return log("Removed " .. h.name, was > 0 and ("Its streak was " .. days(was)) or nil)
end

if cmd == "done" or cmd == "undo" then
  local h = numbered(rest)
  if h then
    local changed = (cmd == "done") and tick(h) or (cmd == "undo" and untick(h))
    if changed then save(list) end
    fillWidget()
    -- A tap logs nothing: the card shows the change.
    if started ~= nil then return end
    if cmd == "done" then
      if not changed then return log(h.name .. " is already done today") end
      return log(h.name .. " done today", days(streak(h)) .. " in a row")
    end
    if not changed then return log(h.name .. " isn't done today") end
    return log("Took today's tick from " .. h.name)
  end
  -- A tap on a row that is gone (the list changed since the card was drawn) shows the list as it is.
  return fillWidget()
end

if cmd ~= "" then return usage() end

-- No words: the list. A run for the widgets page or at its daily time fills the widget and logs nothing.
fillWidget()
if started == nil then logList() end
