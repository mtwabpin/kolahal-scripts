-- unread-feeds.lua — each feed with its unread count and its oldest unread title, the fullest first. No network.
-- @command
-- @desc Each feed with its unread count and its oldest unread title: a widget. unread-feeds [<feed>]
-- @usage [<feed>]
-- @title Unread by feed
-- @icon feed
-- @author Kolahal
-- @version 1.0
-- @widget list 4x2
-- @uses feeds
-- @tags feeds, unread, news, list
-- @requires 0.5.32
--
-- Usage:
--   unread-feeds                each feed with its unread count, the fullest first
--   unread-feeds Space news     that feed's unread titles, the newest first
--
-- Its widget, once you placed it on the widgets page, shows the unread items in all large, over a
-- row for each feed: its name, its oldest unread title, and its unread count, the fullest feed
-- first. A tap on a row logs that feed's unread titles and turns home to the log; a tap elsewhere
-- logs the counts. Nothing is marked read: 'feed read' and gui feeds do that. It counts the newest
-- 50 unread items, which is what Kolahal gives a script. With more, the total reads "50+" and says
-- it counts the newest 50; a row's count is the feed's share of them, "12+", the feed with the most
-- of them first, and its title is the feed's newest unread, as its oldest may be further back. A
-- feed whose unread items are all older than those 50 has no row then.
-- It reads only what Kolahal has fetched, so it makes no request. It needs its "Your feeds"
-- switch, on this script's sheet.

-- What started this run: a tap ("action"), the widgets page ("widget"), or you (nil).
local started = event and event.name

-- The most unread items Kolahal gives a script.
local MAX = 50

-- [s] cut to [n] characters, never in the middle of a letter, with "…" when it was longer. Text
-- that isn't valid UTF-8, such as a title cut in the middle of an emoji, is measured in bytes, so
-- it is cut in bytes too: Lua can't find its letters.
local function cut(s, n)
  if (utf8.len(s) or #s) <= n then return s end
  local at = utf8.offset(s, n)
  if not utf8.len(s) or not at then at = n end
  return s:sub(1, at - 1) .. "…"
end

local function plural(n, one) return n .. " " .. one .. (n == 1 and "" or "s") end

-- Without the "Your feeds" switch the list is empty, as with nothing unread: the card says which.
if not allowed("feeds") then
  if widget then
    widget.show{
      title = "Unread", icon = "feed", color = "link",
      items = {},
      empty = "Needs access to your feeds",
      tap = { args = "", page = "log", label = "Show what to do" },
    }
  end
  if started ~= "widget" then
    log("Unread by feed needs your feeds", "Turn on \"Your feeds\" on this script's sheet")
  end
  return
end

-- The unread items, the newest first, put together by feed. A feed's oldest is its last.
local items = feeds.unread(MAX)
local byName, feedsList = {}, {}
for _, item in ipairs(items) do
  local name = item.feed ~= "" and item.feed or "A feed"
  local f = byName[name]
  if not f then
    f = { name = name, items = {} }
    byName[name] = f
    feedsList[#feedsList + 1] = f
  end
  f.items[#f.items + 1] = item
end
-- The oldest unread: the one with the earliest time, or the last when the feed gives no times.
for _, f in ipairs(feedsList) do
  f.oldest = f.items[#f.items]
  for _, item in ipairs(f.items) do
    if item.time and f.oldest.time and item.time < f.oldest.time then f.oldest = item end
  end
end
-- The fullest feed first; the same count by name.
table.sort(feedsList, function(a, b)
  if #a.items ~= #b.items then return #a.items > #b.items end
  return a.name < b.name
end)

-- With the most Kolahal gives, there may be more: "50+". Then each feed's count is only its share
-- of the newest 50, "12+", and its oldest unread may be further back than they reach.
local total = #items
local capped = total >= MAX
local totalText = capped and (MAX .. "+") or tostring(total)
local function countText(n) return capped and (n .. "+") or tostring(n) end

-- A row's tap gives the feed's name as its words, so a tap logs that feed. A tap's words are at
-- most 200 characters: a longer name is cut, and found again by its start.
local function tapWords(name) return (cut(name, 150):gsub("…$", "")) end

-- A name as a tap's words come back: spaces run together, no case.
local function same(name) return (name:gsub("%s+", " "):gsub("^ ", ""):gsub(" $", ""):lower()) end

-- Its widget: the total large, over a row for each feed, the fullest first. With nothing unread,
-- the total reads 0 and the card says how to follow a feed. With 50 or more, a row shows the
-- feed's newest unread title, its first: a feed's newest is always among the newest 50. The
-- content is old after 15 minutes: feeds are fetched on their own timers.
if widget then
  local rows = {}
  for i, f in ipairs(feedsList) do
    local shown = capped and f.items[1] or f.oldest
    rows[i] = {
      title = cut(f.name, 80),
      detail = (capped and "Newest: " or "Oldest: ") .. cut(shown.title ~= "" and shown.title or "(no title)", 100),
      trailing = countText(#f.items),
      tap = { args = tapWords(f.name), page = "log", label = "Show its unread" },
    }
  end
  local label = "in your feeds"
  if capped then
    label = "the newest " .. MAX .. " in " .. plural(#feedsList, "feed")
  elseif total > 0 then
    label = "in " .. plural(#feedsList, "feed")
  end
  widget.show{
    title = "Unread", icon = "feed", color = "link",
    lead = { value = totalText, unit = "unread", label = label },
    items = rows,
    empty = "Nothing unread. To follow a feed: feed add",
    tap = { args = "", page = "log", label = "Show the counts" },
    staleAfter = 15 * 60,
  }
end

-- A run the widgets page asked for logs nothing.
if started == "widget" then return end

-- A feed named: its unread titles, the newest first.
local asked = argline or ""
if asked ~= "" then
  local found = nil
  for _, f in ipairs(feedsList) do
    if not found and (same(f.name) == same(asked) or same(tapWords(f.name)) == same(asked)) then found = f end
  end
  if not found then
    -- With 50 or more, the feed's unread items may all be older than the newest 50.
    local none = capped and ("None of the newest " .. MAX .. " unread is in ") or "Nothing unread in "
    return log(none .. cut(asked, 30), "'unread-feeds' lists the feeds with unread", { copy = "unread-feeds" })
  end
  local titles = {}
  for i, item in ipairs(found.items) do titles[i] = item.title ~= "" and item.title or "(no title)" end
  return log(cut(found.name, 30) .. ": " .. countText(#found.items) .. " unread",
    fmt.list(titles) .. "\n'gui feeds' opens them", { copy = "gui feeds" })
end

-- No words: each feed with its count.
if total == 0 then
  return log("Nothing unread in your feeds", "'gui feeds' opens your feeds", { copy = "gui feeds" })
end
local rows = {}
for i, f in ipairs(feedsList) do rows[i] = { cut(f.name, 40), #f.items, countText(#f.items) } end
log(totalText .. " unread" .. (capped and (", the newest " .. MAX) or "") .. " in " .. plural(#feedsList, "feed"),
  fmt.bars(rows) .. (capped and ("\nOnly the newest " .. MAX .. " are counted\nA feed may have more, and one with only older unread items is left out") or ""))
