-- days-since.lua — the days since you last did things, such as watering the plants: a tap sets one to today. No network.
-- @command
-- @desc The days since you last did things, such as watering the plants: a widget. days-since [add|done|set|every|rm|undo]
-- @usage [add [<YYYY-MM-DD>] <what>|done <n>|set <n> <YYYY-MM-DD>|every <n> <days>|rm <n>|undo]
-- @title Days since
-- @icon check
-- @author Kolahal
-- @version 1.1
-- @widget list 4x2
-- @tags days since, reminder, chores, list
-- @requires 0.5.32
--
-- Usage:
--   days-since                                the list, with the days since each
--   days-since add Watered the plants         add one, last done today
--   days-since add 2026-11-02 Haircut         add one, last done on that day (a thing already
--                                             in the list, in any capitals, isn't added again)
--   days-since done 2                         set #2 to today
--   days-since set 2 2026-11-20               set the day #2 was last done
--   days-since every 2 60                     #2 is due every 60 days; every 2 off takes that away
--   days-since rm 2                           delete #2
--   days-since undo                           take back the last change of a day, or the last rm
--
-- Its widget, once you placed it on the widgets page, shows a row for each thing, in the order you
-- added them, with the days since you last did it. The order stays the same when you tap, so a
-- row never moves out from under your finger. A tap on a row sets it to today, and the row turns
-- to the good color. A thing with "every 60 days" says when it is due, and its row is in the
-- warning color from the day it is due; the card's badge counts those. A tap by mistake is taken
-- back with days-since undo, which puts the day the tap replaced back. A tap on the card elsewhere
-- logs the list. It needs no access: the list is kept in its own store.

-- What started this run: a tap ("action"), the widgets page ("widget"), or you (nil).
local started = event and event.name

-- At most this many things: a list card keeps 12 rows.
local MAX = 12
local DAY = 86400

-- Today at local noon, and the day of a time as "2026-12-04". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local today = os.time({ year = now.year, month = now.month, day = now.day, hour = 12 })
local function dayOf(t) return os.date("%Y-%m-%d", t) end

-- "2026-11-02" as that day at noon, or nil when it isn't a real date (2026-02-31) or is after today.
local function parseDay(s)
  local y, m, d = (s or ""):match("^(%d%d%d%d)-(%d%d?)-(%d%d?)$")
  if not y then return nil end
  y, m, d = tonumber(y), tonumber(m), tonumber(d)
  local t = os.time({ year = y, month = m, day = d, hour = 12 })
  local back = os.date("*t", t)
  if back.year ~= y or back.month ~= m or back.day ~= d then return nil end
  return t
end

-- The whole days from [t]'s day to today.
local function daysAgo(t) return math.floor(os.difftime(today, t) / DAY + 0.5) end

-- The day as the other scripts write it: "2 Nov", with the year when it isn't this one.
local function dayMonth(t)
  local text = tonumber(os.date("%d", t)) .. " " .. os.date("%b", t)
  if os.date("%Y", t) ~= os.date("%Y", today) then text = text .. " " .. os.date("%Y", t) end
  return text
end

-- [s] cut to [n] characters, never in the middle of a letter. Text that isn't valid UTF-8 is
-- measured in bytes, so it is cut in bytes too: Lua can't find its letters.
local function cut(s, n)
  if (utf8.len(s) or #s) <= n then return s end
  local at = utf8.offset(s, n + 1)
  if not utf8.len(s) or not at then at = n + 1 end
  return s:sub(1, at - 1)
end

local function plural(n, one) return n .. " " .. one .. (n == 1 and "" or "s") end

-- The list, kept as JSON, in the order added: { id, what, since = "2026-11-02", every = 60 or nil }.
-- The id stays with a thing, so a tap on a card drawn before an rm still finds the right one.
local function load(key)
  local raw = store.get(key)
  if not raw then return nil end
  local ok, value = pcall(json.decode, raw)
  if ok and type(value) == "table" then return value end
  return nil
end

local list = load("items") or {}
-- The last change that undo takes back: { id, since, day } for a day that was replaced (day: when
-- it was replaced), or { item, at, day } for a thing that rm deleted (at: its place in the list).
local undo = load("undo")

local function save()
  store.set("items", #list > 0 and json.encode(list) or nil)
end

local function keepUndo(value)
  undo = value
  store.set("undo", value and json.encode(value) or nil)
end

-- Sets [item]'s day to [t]. The day it replaces is kept for undo; when nothing changes, the undo
-- kept before stays, so a second tap on a row can't wipe out the day the first one replaced.
local function setDay(item, t)
  local day = dayOf(t)
  if item.since == day then return false end
  keepUndo({ id = item.id, since = item.since, day = dayOf(today) })
  item.since = day
  save()
  return true
end

local function byId(id)
  for _, item in ipairs(list) do
    if item.id == id then return item end
  end
  return nil
end

-- The number a person types for a thing: its place in the list, from 1.
local function numbered(word)
  local n = tonumber(word)
  if n and list[n] then return list[n] end
  return nil
end

-- [item]'s place in the list, from 1.
local function numberOf(item)
  for i, it in ipairs(list) do
    if it == item then return i end
  end
  return nil
end

-- A name as two things are compared: without the spaces around it, one space between words, and
-- in small letters (A to Z only: Lua knows no other capitals).
local function key(what) return (what:gsub("^%s+", ""):gsub("%s+$", ""):gsub("%s+", " "):lower()) end

-- The thing in the list that is [what] already, or nil.
local function sameAs(what)
  local k = key(what)
  for _, item in ipairs(list) do
    if key(item.what) == k then return item end
  end
  return nil
end

-- How a thing stands: the days since, how many are left until it is due (nil without every),
-- and its role on the card.
local function standing(item)
  local t = parseDay(item.since) or today
  local days = daysAgo(t)
  local left = item.every and (item.every - days) or nil
  local color = nil
  if left and left <= 0 then color = "warn" elseif days == 0 then color = "good" end
  return t, days, left, color
end

-- The row's second line: "Every 60 days, due in 6 days", "Every 60 days, 3 days over", or the
-- day it was last done, "Since 2 Nov".
local function detail(item, t, left)
  if not left then return "Since " .. dayMonth(t) end
  local every = "Every " .. plural(item.every, "day")
  if left > 1 then return every .. ", due in " .. left .. " days" end
  if left == 1 then return every .. ", due tomorrow" end
  if left == 0 then return every .. ", due today" end
  return every .. ", " .. plural(-left, "day") .. " over"
end

-- The days on a row: "Today", or "54 d" as the card has room for.
local function trailing(days) return days == 0 and "Today" or (days .. " d") end

-- Its widget: a row for each thing, in the order added. A tap on a row runs this script with
-- "tap" and the thing's id. Things that are due have the warning color, and the badge counts them,
-- so a small card that shows only the first rows still says some are due. On the day of a change,
-- the footer says how to take it back. The content is old at midnight, when every count goes up.
local function fillWidget()
  if not widget then return end
  local rows, due = {}, 0
  for i, item in ipairs(list) do
    local t, days, left, color = standing(item)
    if color == "warn" then due = due + 1 end
    rows[i] = {
      title = item.what, detail = detail(item, t, left), trailing = trailing(days), color = color,
      tap = { args = "tap " .. item.id, label = "Set to today" },
    }
  end
  local midnight = os.time({ year = now.year, month = now.month, day = now.day + 1, hour = 0 })
  widget.show{
    title = "Days since", icon = "check",
    items = rows,
    empty = "To add one: days-since add Watered the plants",
    badge = due > 0 and (due .. " due") or nil,
    footer = (undo and undo.day == dayOf(today)) and "To take back the last change: days-since undo" or nil,
    tap = { args = "list", page = "log", label = "Show the list" },
    -- A change on another card, or typed, fills only that card or the first one. So the content
    -- is old after 15 minutes, and at midnight at the latest: this card shows the change then.
    staleAfter = math.max(60, math.min(900, midnight - os.time())),
  }
end

-- The list in the log: one table, with the number that done, set, every and rm take.
local function logList()
  if #list == 0 then
    return log("Nothing in the list yet", "To add one: days-since add Watered the plants", { copy = "days-since add Watered the plants" })
  end
  local rows = { { "#", "What", "Days", "Since", "Every" } }
  for i, item in ipairs(list) do
    local t, days, left, color = standing(item)
    local count = tostring(days)
    if color then count = fmt.color(color, count) end
    rows[#rows + 1] = { tostring(i), item.what, count, dayMonth(t), item.every and plural(item.every, "day") or "" }
  end
  log("Days since", fmt.table(rows, { header = true, align = "llrll" }))
end

local function usage()
  log("Usage: days-since [<word> …]",
    "add [YYYY-MM-DD] <what>\ndone <n>, set <n> YYYY-MM-DD\nevery <n> <days>|off\nrm <n>, undo")
end

-- With no number typed the word is empty: the line then reads "No thing #? in the list".
local function noSuch(word)
  log("No thing #" .. ((word or "") ~= "" and word or "?") .. " in the list", "'days-since' lists them", { copy = "days-since" })
end

local cmd, rest = (argline or ""):match("^%s*(%S*)%s*(.-)%s*$")

-- A tap on a row: its thing is set to today. One that was removed meanwhile is left alone.
if cmd == "tap" then
  local item = byId(tonumber(rest))
  if item then setDay(item, today) end
  return fillWidget()
end

-- A tap elsewhere on the card: the list in the log.
if cmd == "list" then
  fillWidget()
  return logList()
end

if cmd == "add" then
  local first, after = rest:match("^(%S+)%s*(.*)$")
  local t, what = today, rest
  if first and first:match("^%d%d%d%d%-") then
    t = parseDay(first)
    if not t or t > today then return log("Not a day up to today: " .. first, "Such as 2026-11-02") end
    what = after
  end
  if what == "" then return usage() end
  what = cut(what, 80)
  -- A thing that is in the list already isn't added twice, whatever its capitals and spaces: its
  -- row is where its day changes.
  local same = sameAs(what)
  if same then
    local n = numberOf(same)
    return log("Already in the list: #" .. n .. " " .. same.what,
      "A tap on its row sets it to today\n'days-since set " .. n .. " YYYY-MM-DD' sets another day",
      { copy = "days-since set " .. n .. " " .. dayOf(t) })
  end
  if #list >= MAX then
    return log("The list has " .. MAX .. " things already", "'days-since rm <n>' deletes one")
  end
  local id = (tonumber(store.get("next")) or 1)
  store.set("next", tostring(id + 1))
  list[#list + 1] = { id = id, what = what, since = dayOf(t) }
  save()
  fillWidget()
  local days = daysAgo(t)
  return log("Added #" .. #list .. ": " .. what,
    (days == 0 and "Last done today" or ("Last done " .. dayMonth(t) .. ", " .. plural(days, "day") .. " ago"))
      .. "\nA tap on its row sets it to today")
end

if cmd == "done" or cmd == "set" then
  local word, date = rest:match("^(%S*)%s*(.-)$")
  local item = numbered(word)
  if not item then return noSuch(word) end
  local t = today
  if cmd == "set" then
    t = parseDay(date)
    if not t or t > today then return log("Not a day up to today: " .. (date ~= "" and date or "?"), "Such as 2026-11-02") end
  end
  local before = parseDay(item.since)
  local changed = setDay(item, t)
  fillWidget()
  if not changed then return log(item.what .. ": already " .. dayMonth(t)) end
  return log(item.what .. ": " .. (daysAgo(t) == 0 and "today" or dayMonth(t)),
    "It was " .. (before and dayMonth(before) or item.since) .. "\n'days-since undo' takes it back", { copy = "days-since undo" })
end

if cmd == "every" then
  local word, value = rest:match("^(%S*)%s*(.-)$")
  local item = numbered(word)
  if not item then return noSuch(word) end
  local n, was = tonumber(value), item.every
  if value == "off" then
    if not was then return log(item.what .. " has no every") end
    item.every = nil
  elseif n and n >= 1 and n <= 3650 and n == math.floor(n) then
    item.every = n
  else
    return log("Not a number of days: " .. (value ~= "" and value or "?"), "Such as days-since every " .. word .. " 30\nOr off for none")
  end
  save()
  fillWidget()
  local t, _, left = standing(item)
  return log(item.what .. ": " .. (item.every and ("every " .. plural(n, "day")) or ("no longer every " .. plural(was, "day"))),
    item.every and detail(item, t, left) or nil)
end

if cmd == "rm" then
  local n = tonumber(rest)
  local item = numbered(rest)
  if not item then return noSuch(rest) end
  table.remove(list, n)
  save()
  keepUndo({ item = item, at = n, day = dayOf(today) })
  fillWidget()
  return log("Removed " .. item.what, "'days-since undo' puts it back", { copy = "days-since undo" })
end

if cmd == "undo" then
  local last = undo
  if not last then
    fillWidget()
    return log("Nothing to undo")
  end
  if last.item then
    -- A deleted thing goes back to its place. With the list full meanwhile, it waits.
    if #list >= MAX then return log("The list has " .. MAX .. " things already", "'days-since rm <n>' deletes one") end
    local at = math.max(1, math.min(tonumber(last.at) or (#list + 1), #list + 1))
    table.insert(list, at, last.item)
    save()
    keepUndo(nil)
    fillWidget()
    return log("Put back #" .. at .. ": " .. last.item.what)
  end
  local item = byId(last.id)
  keepUndo(nil)
  if not item then
    fillWidget()
    return log("Nothing to undo", "The thing it changed was removed")
  end
  item.since = last.since
  save()
  fillWidget()
  local t = parseDay(item.since) or today
  local days = daysAgo(t)
  return log(item.what .. ": back to " .. dayMonth(t), days == 0 and "Today" or (plural(days, "day") .. " ago"))
end

if cmd ~= "" then return usage() end

-- No words: the list in the log. A run the widgets page asked for fills the card and logs nothing.
fillWidget()
if started == nil then logList() end
