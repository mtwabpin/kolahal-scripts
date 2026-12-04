-- app-time.lua — today's time in one app, its daily average this week, and a line of the week. No network.
-- @title App time
-- @icon timer
-- @desc Today's time in one app, beside its daily average this week, over a line of the week: a widget
-- @author Kolahal
-- @version 1.0
-- @widget stat 2x1
-- @every 1h
-- @uses usage
-- @option app "" The app: its name as the phone shows it, such as YouTube, or its package name
-- @tags screen time, usage, app
-- @requires 0.5.32
--
-- Usage:
--   script set app-time app YouTube     the app the first card follows
--   script run app-time                 that app's time today and on the days kept
--
-- Its widget, once you placed it on the widgets page, shows today's time in one app large, the
-- app's daily average, and how far today is over it once it is, over a line of the app's
-- time on each of the last 7 days. Set the app in the app option: on a further card, on its
-- settings page under This card, so each card can follow another app. Until an app is set, the
-- card says how to set it. A tap on the card logs the app's days and turns home to the log.
--
-- The name is matched, ignoring case, to the 30 apps used most today (a minute or more), then
-- to the 5 used most over the weeks Android keeps, by the names the usage command shows. A name
-- found once is remembered, so the card works on a day the app isn't used. A package name, such
-- as com.google.android.youtube, is taken as it is.
--
-- The daily average is Android's, over its current week (its weeks don't start on a Monday);
-- until that week has run a day, over the weeks Android keeps. Scripts get no day-by-day time
-- for one app, so the line is the script's own: it runs each hour and keeps the minutes of each
-- app a card follows, for 7 days. The line starts on the day a card first shows the app.
-- It needs usage access for Kolahal (allow usage) and its own "Your app usage" switch.

-- What started this run: its hourly timer ("every"), the widgets page ("widget"), a tap
-- ("action"), or you (nil).
local started = event and event.name

-- The days it keeps and draws: today and the 6 before it.
local DAYS = 7

-- The day that was `back` days before today, as "2026-12-04". Noon keeps clear of the hour that a
-- clock change adds or removes.
local now = os.date("*t")
local function noon(back)
  return os.time({ year = now.year, month = now.month, day = now.day - back, hour = 12 })
end
local function day(back) return os.date("%Y-%m-%d", noon(back)) end

-- Minutes as people say them: "4h 12m", or "38m".
local function duration(minutes)
  minutes = math.floor(minutes or 0)
  if minutes >= 60 then return string.format("%dh %dm", minutes // 60, minutes % 60) end
  return minutes .. "m"
end

-- The apps the cards follow, one a line: the package, the last day a card asked for it, and the
-- phone's name for it: "com.google.android.youtube<tab>2026-12-04<tab>YouTube". So a name found
-- once is found again on a day the app isn't used.
local follows = {}
local function saveFollows()
  local kept = {}
  for pkg, f in pairs(follows) do kept[#kept + 1] = pkg .. "\t" .. f.day .. "\t" .. f.name end
  table.sort(kept)
  store.set("follows", table.concat(kept, "\n"))
end
-- One no card asked for in 7 days is dropped, with its days.
local dropped = false
for pkg, d, name in (store.get("follows") or ""):gmatch("([^\t\n]+)\t(%d+%-%d+%-%d+)\t([^\n]*)") do
  if d >= day(DAYS - 1) then
    follows[pkg] = { day = d, name = name }
  else
    store.set("days:" .. pkg, nil)
    dropped = true
  end
end
if dropped then saveFollows() end

-- An app's minutes on each kept day: "2026-12-03=35 2026-12-04=47".
local function daysOf(pkg)
  local days = {}
  for d, m in (store.get("days:" .. pkg) or ""):gmatch("(%d+%-%d+%-%d+)=(%d+)") do
    if d >= day(DAYS - 1) then days[d] = tonumber(m) end
  end
  return days
end
local function saveDays(pkg, days)
  local kept = {}
  for back = DAYS - 1, 0, -1 do
    if days[day(back)] then kept[#kept + 1] = day(back) .. "=" .. math.floor(days[day(back)]) end
  end
  store.set("days:" .. pkg, table.concat(kept, " "))
end

-- Its hourly timer with no app followed and no card placed has nothing to keep or fill: it stops
-- before it reads the day's usage.
if started == "every" and next(follows) == nil and not (widget and allowed("widget")) then return end

-- Today's time in each app used a minute or more, the 30 used most. Nil without usage access.
local today = usage.today(30)
local function minutesOf(pkg)
  for _, a in ipairs(today.apps) do
    if a.pkg == pkg then return math.floor(a.minutes) end
  end
  -- Not among them: under a minute today.
  return 0
end

-- Its hourly timer: keep today's minutes of each app a card follows. Only the first card is
-- filled by it; with none placed, that is all.
if started == "every" then
  if today == nil then return end
  for pkg in pairs(follows) do
    local days = daysOf(pkg)
    days[day(0)] = minutesOf(pkg)
    saveDays(pkg, days)
  end
  if not (widget and allowed("widget")) then return end
end

local word = (args or {})[1]
-- A tap on the card, or a run by hand, logs what the card shows.
local logging = started == nil or (started == "action" and word == "days")
local tap = { args = "days", page = "log", label = "Show the app's days" }

-- Nil without usage access or the switch: the card says so, and a tap says what to do.
if today == nil then
  if widget then
    widget.show{ title = "App time", icon = "timer", value = "–", label = "Needs usage access",
      tap = { args = "days", page = "log", label = "Show what to do" } }
  end
  if logging then
    log("App time needs usage access", "Run allow usage, and turn on \"Your app usage\" on this script's sheet")
  end
  return
end

-- The app the card follows: its own option on a further card, the script's on the first one.
local wanted = (options.app or ""):gsub("^%s+", ""):gsub("%s+$", "")

if wanted == "" then
  if widget then
    widget.show{ title = "App time", icon = "timer", value = "–", label = "Choose the app in the card's settings",
      tap = { args = "days", page = "log", label = "Show how to set the app" } }
  end
  if logging then
    log("No app chosen", "Set it in the card's settings, under This card\nOr run script set app-time app YouTube",
      { copy = "script set app-time app YouTube" })
  end
  return
end

-- The app's package and its name: from today's apps, the apps followed before, or the week's top
-- apps. Nil when no app by that name has been used.
local function find()
  local lower = wanted:lower()
  for _, a in ipairs(today.apps) do
    if a.app:lower() == lower or a.pkg == wanted then return a.pkg, a.app end
  end
  for pkg, f in pairs(follows) do
    if f.name:lower() == lower or pkg == wanted then return pkg, f.name end
  end
  local week = usage.summary("week")
  for _, a in ipairs((week and week.top) or {}) do
    if a.app:lower() == lower or a.pkg == wanted then return a.pkg, a.app end
  end
  -- A package name: words of letters and digits joined by dots, no spaces.
  if wanted:match("^[%a_][%w_]*%.[%w_.]*[%w_]$") then return wanted, wanted end
  return nil, wanted
end

local pkg, name = find()

if not pkg then
  if widget then
    widget.show{ title = name, icon = "timer", value = "–", label = name .. " not used today",
      tap = { args = "days", page = "log", label = "Show what to do" } }
  end
  if logging then
    log("No app named " .. name .. " used today",
      "The name is matched to the apps used a minute or more today\n" ..
      "A package name works too, such as com.google.android.youtube")
  end
  return
end

-- Today's minutes, kept for the line, and the app followed for the hourly timer.
local minutes = minutesOf(pkg)
local days = daysOf(pkg)
days[day(0)] = minutes
saveDays(pkg, days)
if not follows[pkg] or follows[pkg].day ~= day(0) or follows[pkg].name ~= name then
  follows[pkg] = { day = day(0), name = name:gsub("[\t\n]", " ") }
  saveFollows()
end

-- The daily average: Android's current week once it has run a day, else the weeks Android keeps.
local average, averageLabel = nil, "Week average"
local summary = usage.summary("week", pkg)
if summary then
  for _, row in ipairs(summary.rows or {}) do
    if row.current then average = row.perDay end
  end
  if average == nil and summary.perDay then average, averageLabel = summary.perDay, "Daily average" end
end

-- The line behind the value: the kept days, the oldest first. Two days at least make a line.
local points, rows = {}, {}
for back = DAYS - 1, 0, -1 do
  local m = days[day(back)]
  if m then
    points[#points + 1] = m
    rows[#rows + 1] = { back == 0 and "Today" or os.date("%a", noon(back)), m, duration(m) }
  end
end

-- How far today is over the average: "+12m". Under it there is nothing to say yet: the day isn't
-- over, and every morning would read as a good day.
local delta, trend = nil, nil
if average then
  local d = minutes - math.floor(average)
  if d > 0 then delta, trend = "+" .. duration(d), "up" end
end

if widget then
  widget.show{
    title = name, icon = "timer", color = "info",
    value = duration(minutes),
    label = name .. " today",
    delta = delta, trend = trend,
    more = average and { { value = duration(average), label = averageLabel } } or nil,
    points = #points > 1 and points or nil,
    tap = tap,
    -- Usage moves all the time: a new look when the card shows after 15 minutes.
    staleAfter = 15 * 60,
  }
end

if logging then
  local body = average and (averageLabel .. ": " .. duration(average) .. " a day") or "No average from Android yet"
  if #rows > 1 then body = body .. "\n" .. fmt.bars(rows) end
  log(name .. " today: " .. duration(minutes), body)
end
