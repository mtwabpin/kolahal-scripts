-- habits.lua — a checklist of today's habits, each with its streak in days, and a page of the last 30 days. No network.
-- @command
-- @desc Today's habits as a checklist, each with its streak: a widget. gui habits opens a page of the last 30 days. habits [add <name>|rm <n>|done <n>|undo <n>|days]
-- @usage [add <name>|rm <n>|done <n>|undo <n>|days]
-- @title Today's habits
-- @icon checklist
-- @author Kolahal
-- @version 1.2
-- @widget list 4x2
-- @page days
-- @tags habit, streak, checklist
-- @requires 0.5.38
--
-- Usage:
--   habits                      the habits, ticked or not today, with their streaks
--   habits add Floss            add a habit at the end of the list
--   habits rm 2                 remove habit #2, with its streak
--   habits done 2               tick habit #2 for today
--   habits undo 2               take today's tick from habit #2 away
--   habits days                 the last 30 days in the log; gui habits opens their page
--
-- Its widget, once you placed it on the widgets page, shows a row for each habit: a checkbox, its
-- name and its streak, the days in a row that you did it. A tap on a row ticks it for today, and a
-- second tap takes the tick away, as habits done and habits undo do. At midnight the ticks clear.
-- A streak carries on while today is still open, and ends when a whole day goes by without a tick.
-- Once every habit is ticked, the widget is in the theme's good colour. Its content is old at
-- midnight, so the widgets page runs it again when it next shows the card: the new day starts
-- with no ticks. A long-press on the card shows Last 30 days, which opens its page.
--
-- The page shows today's checklist (a tap ticks a row or takes its tick away; a long-press on a row
-- offers Undo and Remove), a bar for each of the last 30 days with how many habits were ticked, in
-- the good colour when all were, and a row for each habit with its streak, its longest and how many
-- of the 30 days it was ticked. Add a habit adds one. Pages are in Lab (Plugin pages on Settings'
-- Lab page): gui habits opens it. A typed command writes to the log, as habits does without pages:
-- habits days writes a row for each habit there.
--
-- The habits are kept in its own store, with the days each was ticked in the last 60 days and its
-- longest streak, and every widget of it shows the same list. It needs no access. For one habit
-- with a dot for each day, the habit script does that.

-- What started this run: the widgets page ("widget"), a tap or a menu ("action"), a page's button,
-- row or form ("page"), or you (nil).
local started = event and event.name
local fromPage = started == "page"

-- A list card keeps 12 rows: more habits than that would not show.
local MAX = 12
-- The days kept for each habit, and the days the page shows.
local KEEP, SHOWN = 60, 30

-- The day that was `back` days before today, as "2026-11-14". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end
local today, yesterday = day(0), day(1)
-- The day `n` days after `date` ("2026-11-14").
local function after(date, n)
  local y, m, d = date:match("^(%d+)-(%d+)-(%d+)$")
  return os.date("%Y-%m-%d", os.time({ year = tonumber(y), month = tonumber(m), day = tonumber(d) + n, hour = 12 }))
end

-- The habits, in the order they were added: { name, last, run, days, best }. `last` is the last day
-- ticked, and `run` the days in a row up to it: that is all a streak needs. `days` are the days it
-- was ticked in the last 60, for the page, and `best` the longest streak that has ended. A habit
-- from 1.0 has no days: they are its run's.
local function load()
  local ok, list = pcall(json.decode, store.get("habits") or "[]")
  if not ok or type(list) ~= "table" then return {} end
  local kept = {}
  for _, h in ipairs(list) do
    if type(h) == "table" and type(h.name) == "string" then
      local habit = { name = h.name, last = h.last, run = tonumber(h.run) or 0, best = tonumber(h.best) or 0, days = {} }
      if type(h.days) == "table" then
        for _, d in ipairs(h.days) do
          if type(d) == "string" and d >= day(KEEP - 1) then habit.days[#habit.days + 1] = d end
        end
      elseif type(h.last) == "string" then
        for back = math.min(habit.run, KEEP) - 1, 0, -1 do
          local d = after(h.last, -back)
          if d >= day(KEEP - 1) then habit.days[#habit.days + 1] = d end
        end
      end
      kept[#kept + 1] = habit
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

-- Ticks today. A tick the day after the last one carries the streak on; after a gap it starts at 1,
-- and the streak that ended counts toward the longest.
local function tick(h)
  if isDone(h) then return false end
  if h.last == yesterday then
    h.run = h.run + 1
  else
    if h.run > h.best then h.best = h.run end
    h.run = 1
  end
  h.last = today
  h.days[#h.days + 1] = today
  return true
end

-- Takes today's tick away: the streak is again what it was before the tick. A streak of 1 came
-- from a tick after a gap, so nothing before today is part of it.
local function untick(h)
  if not isDone(h) then return false end
  if h.run > 1 then h.run, h.last = h.run - 1, yesterday else h.run, h.last = 0, nil end
  for i = #h.days, 1, -1 do if h.days[i] == today then table.remove(h.days, i) end end
  return true
end

-- The longest streak: one that ended, the longest in the days kept, or the one going on.
local function longest(h)
  local set, best, run = {}, math.max(h.best, streak(h)), 0
  for _, d in ipairs(h.days) do set[d] = true end
  for back = KEEP - 1, 0, -1 do
    run = set[day(back)] and run + 1 or 0
    if run > best then best = run end
  end
  return best
end

local function days(n) return n == 1 and "1 day" or (n .. " days") end
local function trim(s) return ((s or ""):gsub("^%s+", ""):gsub("%s+$", "")) end

local list = load()

-- Its widget: a row for each habit, with its checkbox, and its streak at the end. A tap on a row
-- runs this script again with "done 2", or "undo 2" once it is ticked, so a tap by mistake is taken
-- back by a second one. A long-press on the card shows Last 30 days, which opens the page. Each
-- widget's content is old at midnight, so the widgets page runs it for the new day as soon as it
-- is seen.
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
    menu = { { label = "Last 30 days", args = "days" } },
    -- A change on another card, or typed, fills only that card or the first one. So the content
    -- is old after 15 minutes, and at midnight at the latest: this card shows the change then.
    staleAfter = math.max(60, math.min(900, midnight - os.time())),
  }
end

-- How many of the last 30 days a habit was ticked.
local function shownDays(h)
  local n = 0
  for _, d in ipairs(h.days) do if d >= day(SHOWN - 1) then n = n + 1 end end
  return n
end

-- The page: today's checklist (a tap ticks or unticks a row, a long-press offers Undo and Remove), a
-- bar for each of the last 30 days with how many habits were ticked, and a row for each habit with
-- its streak, its longest and its days of the 30. Add a habit adds one. Returns false where no page
-- can open.
local function showPage()
  local checklist, breakdown, ticked = {}, {}, 0
  local perDay = {}
  for back = SHOWN - 1, 0, -1 do perDay[day(back)] = 0 end
  for i, h in ipairs(list) do
    local done = isDone(h)
    if done then ticked = ticked + 1 end
    local menu = {}
    if done then menu[#menu + 1] = { label = "Undo", args = "undo " .. i } end
    menu[#menu + 1] = { label = "Remove", args = "rm " .. i, danger = true }
    checklist[i] = {
      title = h.name, trailing = days(streak(h)), done = done, menu = menu,
      tap = done and { args = "undo " .. i, label = "Undo" } or { args = "done " .. i, label = "Done today" },
    }
    for _, d in ipairs(h.days) do if perDay[d] then perDay[d] = perDay[d] + 1 end end
    local n = shownDays(h)
    breakdown[i] = {
      title = h.name,
      detail = "Streak " .. days(streak(h)) .. ", longest " .. days(longest(h)),
      trailing = n .. " of " .. SHOWN,
      range = { low = 0, high = n },
    }
  end
  local points, said = {}, {}
  for back = SHOWN - 1, 0, -1 do
    points[#points + 1] = perDay[day(back)]
    said[#said + 1] = tostring(perDay[day(back)])
  end
  local names = {}
  for i, h in ipairs(list) do names[i] = h.name end
  local cards = { { kind = "list", size = "4x2", items = checklist, empty = "No habits yet: Add a habit adds one" } }
  if #list > 0 then
    cards[#cards + 1] = {
      kind = "chart", size = "4x2", style = "bars", points = points, min = 0, max = #list,
      label = "Habits ticked a day",
      labels = { (os.date("%d %b", noon(SHOWN - 1)):gsub("^0", "")), "Today" },
      goal = { value = #list, label = "All" },
      zones = { { from = #list, color = "good" } },
      summary = "Habits ticked on each of the last " .. SHOWN .. " days, of " .. #list .. ": " .. table.concat(said, ", "),
    }
    cards[#cards + 1] = { kind = "list", size = "4x2", items = breakdown }
  end
  return page.show{
    title = "Habits",
    subtitle = #list > 0 and (ticked .. " of " .. #list .. " done today") or "No habits yet",
    cards = cards,
    buttons = {
      {
        label = "Add a habit", icon = "add", args = "add",
        form = { title = "Add a habit", fields = { { name = "name", kind = "text", label = "Habit", hint = "Floss", max = 80, notIn = names } } },
      },
    },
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

-- The last 30 days in the log, where no page opens: a row for each habit.
local function logDays()
  if #list == 0 then
    return log("No habits yet", "'habits add Floss' adds one", { copy = "habits add Floss" })
  end
  local rows = { { "Habit", "Streak", "Longest", SHOWN .. " days" } }
  for _, h in ipairs(list) do
    rows[#rows + 1] = { h.name, days(streak(h)), days(longest(h)), shownDays(h) .. " of " .. SHOWN }
  end
  log("Habits in the last " .. SHOWN .. " days", fmt.table(rows, { header = true, align = "lrrr" }))
end

-- After a change from the page: the page again.
local function again()
  if fromPage then showPage() end
end

local function usage()
  log(fmt.color("muted", "Usage: habits [add|rm|done|undo|days]"), "habits add <name>\nhabits rm|done|undo <n>")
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

if cmd == "days" then
  fillWidget()
  if not showPage() then logDays() end
  return
end

if cmd == "add" then
  local values = (event and event.values) or {}
  local name = trim(values.name or rest)
  if name == "" then return usage() end
  if #list >= MAX then
    if event and event.values then return form.error("There are " .. MAX .. " habits already: a card shows " .. MAX .. " at most") end
    return log("There are " .. MAX .. " habits already", "A card shows " .. MAX .. " at most\n'habits rm <n>' removes one")
  end
  for i, h in ipairs(list) do
    if h.name:lower() == name:lower() then
      if event and event.values then return form.error("Already in the list", "name") end
      return log(h.name .. " is already #" .. i)
    end
  end
  list[#list + 1] = { name = name, run = 0, best = 0, days = {} }
  save(list)
  fillWidget()
  if fromPage then return again() end
  local n = #list
  return log("Added " .. name .. " as #" .. n, "'habits done " .. n .. "' ticks it today", { copy = "habits done " .. n })
end

if cmd == "rm" then
  local h, n = numbered(rest)
  if not h then return again() end
  table.remove(list, n)
  save(list)
  fillWidget()
  if fromPage then return again() end
  local was = streak(h)
  return log("Removed " .. h.name, was > 0 and ("Its streak was " .. days(was)) or nil)
end

if cmd == "done" or cmd == "undo" then
  local h = numbered(rest)
  if h then
    local changed = (cmd == "done") and tick(h) or (cmd == "undo" and untick(h))
    if changed then save(list) end
    fillWidget()
    -- A tap logs nothing: the card, or the page, shows the change.
    if started ~= nil then return again() end
    if cmd == "done" then
      if not changed then return log(h.name .. " is already done today") end
      return log(h.name .. " done today", days(streak(h)) .. " in a row")
    end
    if not changed then return log(h.name .. " isn't done today") end
    return log("Took today's tick from " .. h.name)
  end
  -- A tap on a row that is gone (the list changed since the card was drawn) shows the list as it is.
  fillWidget()
  return again()
end

if cmd ~= "" then return usage() end

-- No words: the list. A run for the widgets page fills the widget and logs nothing.
fillWidget()
if started == nil then logList() end
