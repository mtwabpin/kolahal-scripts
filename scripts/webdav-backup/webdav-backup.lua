-- webdav-backup.lua — your full backup, sent to a WebDAV folder once a day.
-- @command
-- @desc Sends your full backup to a WebDAV folder (Nextcloud, ownCloud, many NAS boxes) once a day, or now with webdav-backup. It has your notes, to-dos, reminders, the log, settings and other plugins' data
-- @usage [replace]
-- @title WebDAV backup
-- @icon cloud_upload
-- @author Kolahal
-- @version 1.1
-- @requires 1.12.0
-- @every 1d
-- @notify
-- @uses backup
-- @option url "" The WebDAV folder's https address, such as https://cloud.example.com/remote.php/dav/files/you/Backups/
-- @option user "" Your user name on the server
-- @option file kolahal-backup.json The backup's file name in that folder
-- @secret WEBDAV_PASSWORD * An app password for your user, made on the server (Nextcloud: Settings → Security)
-- @tags backup, webdav, nextcloud
--
-- Sends the same file as Settings → Backup → Export everything to a WebDAV folder: Nextcloud's,
-- ownCloud's, or one on a NAS box that offers WebDAV. The backup has your notes, to-dos, reminders,
-- the log (without notifications and calls), and what other plugins keep: send it only to a server
-- you trust. Talks to: the server at its url option only, over https.
--
-- It writes one file, replaced each time. Nextcloud and ownCloud keep the older versions of a file
-- themselves (the file's Versions tab).
--
-- It replaces only the file it sent from this phone. When the server has another one under that
-- name, such as the backup of the phone you had before, it sends nothing and says so. On a new
-- phone, download that file and import it first (Settings → Backup), then run webdav-backup
-- replace. Or keep both: set another name in the file option. Two phones need a name each.
--
-- To set it up:
--   1. Make the folder on the server: the upload doesn't make one.
--   2. plugin set webdav-backup url https://cloud.example.com/remote.php/dav/files/you/Backups/
--      Nextcloud shows the address under Files → Files settings → WebDAV; add the folder's name.
--   3. plugin set webdav-backup user you
--   4. On the server, make an app password (Nextcloud: Settings → Security → Devices & sessions),
--      and set it as WEBDAV_PASSWORD: Plugins → webdav-backup → Secrets.
--   5. Switch the plugin on, with Your full backup. It runs once a day.
--
--   webdav-backup           send the backup now
--   webdav-backup replace   the same, over a file this phone didn't send
--
-- A run by its timer says in a notification when the backup couldn't be made or sent; a run you start
-- says it in the log.

local PASSWORD = "WEBDAV_PASSWORD"
local SET_URL = "plugin set webdav-backup url https://cloud.example.com/remote.php/dav/files/you/Backups/"
local SET_FILE = "plugin set webdav-backup file my-phone.json"

-- Started by its timer (event.name "every"), or by you (nil).
local byTimer = event ~= nil and event.name == "every"

-- A failure: a line in the log, and a notification when nobody is looking at the log.
-- [hints] go under the first line, one to a line; Copy gives [copy].
local function fail(what, hints, copy)
  log(fmt.color("bad", what), table.concat(hints, "\n"), copy and { copy = copy } or nil)
  if byTimer then notify("Backup not sent", what .. "\n" .. table.concat(hints, "\n")) end
end

-- [n] bytes as people read them: 820 B, 34 KB, 1.4 MB.
local function size(n)
  if n < 1000 then return n .. " B" end
  if n < 1000 * 1000 then return string.format("%d KB", math.floor(n / 1000 + 0.5)) end
  return string.format("%.1f MB", n / (1000 * 1000))
end

-- A file name as it goes in an address: letters, digits and - . _ ~ as they are, the rest %XX.
local function encoded(name)
  return (name:gsub("[^%w%-%._~]", function(c) return string.format("%%%02X", c:byte()) end))
end

local word = (argline or ""):match("^%s*(.-)%s*$")
if word ~= "" and word ~= "replace" then
  return log(fmt.color("muted", "Usage: webdav-backup [replace]"),
    "Sends your full backup now\nreplace: over a file this phone didn't send")
end

-- ---------------------------------------------------------------- settings

local folder = (options.url or ""):gsub("^%s+", ""):gsub("%s+$", "")
if folder == "" then
  return fail("No WebDAV folder set", { "Set its address: " .. SET_URL }, SET_URL)
end
local host = folder:match("^https://([^/?#:@]+)")
if not host or folder:match("[%s?#]") then
  return fail(folder .. " isn't a folder's https address", { "Such as: " .. SET_URL }, SET_URL)
end

local file = (options.file or ""):gsub("^%s+", ""):gsub("%s+$", "")
-- Empty only when you emptied it: the option's own default is the name.
if file == "" then
  return fail("No file name set", { "Set the file option: Plugins → webdav-backup → Options" })
end
if file:find("/", 1, true) then
  return fail("The file name can't have a /", { "Put folders in the url option" })
end

local user = (options.user or ""):gsub("^%s+", ""):gsub("%s+$", "")
if user == "" then
  return fail("No user name set", { "plugin set webdav-backup user you" }, "plugin set webdav-backup user ")
end
if user:find(":", 1, true) then
  return fail("A user name can't have a :", { "Set the user option again" })
end

local password = secrets.get(PASSWORD)
if not password then
  return fail("Set WEBDAV_PASSWORD", {
    "Plugins → webdav-backup → Secrets",
    "An app password for your user, made on the server",
  }, "plugin secret webdav-backup " .. PASSWORD)
end

-- ---------------------------------------------------------------- the server

-- The folder and the name, with exactly one slash between them.
local target = folder:gsub("/+$", "") .. "/" .. encoded(file)

-- One request for the file, signed in: the answer, or nil after saying that the server can't be reached.
local function request(o)
  o.url = target
  -- Kolahal fills in the password and makes the Basic sign-in itself: the plugin never sees it.
  o.auth = { user = user, password = password }
  local sent, r = pcall(http.request, o)
  if sent then return r end
  fail("Couldn't reach " .. host, { tostring(r) })
end

-- Says that the server answered with another address: a redirect, which Kolahal doesn't follow with
-- an upload. When the address ends in the file's name, the rest is the folder's new address.
local function moved(status, address)
  -- Without what may follow the path, such as a sign-in page's long query.
  address = (address or ""):gsub("[?#].*$", "")
  local at = address:match("^(https://.+/)[^/]+$")
  if at and address:sub(#at + 1) == encoded(file) then
    local set = "plugin set webdav-backup url " .. at
    return fail("The folder has another address", { "The server names " .. at, "To use it: " .. set }, set)
  end
  local hints = { "Check the url option: it must be the folder's WebDAV address" }
  if address ~= "" then table.insert(hints, 1, "The server points to " .. address:sub(1, 200)) end
  fail("HTTP " .. status .. " from " .. host, hints)
end

-- Says why the server didn't do as asked, from its answer [r].
local function refused(r)
  local status = r.status
  if status >= 300 and status < 400 then return moved(status, r.headers and r.headers.location) end
  local hint
  if status == 401 or status == 403 then
    hint = "Check the user option and the app password in WEBDAV_PASSWORD"
  elseif status == 404 or status == 409 then
    hint = "The folder must exist: make it on the server first"
  elseif status < 300 or status == 405 or status == 501 then
    -- A web page, or a server that doesn't know WebDAV's requests.
    hint = "Check the url option: it must be the folder's WebDAV address"
  else
    hint = "Try again later, or check the server"
  end
  fail("HTTP " .. status .. " from " .. host, { hint })
end

-- Asks WebDAV for the file itself (PROPFIND, Depth 0). Returns "none" when the server has no such
-- file, its size in bytes as text, or "?" when the server doesn't say one. Nil after saying what
-- went wrong. Only WebDAV answers 207, so a sign-in page that a redirect led to isn't taken for one.
local function sizeThere()
  local r = request{ method = "PROPFIND", headers = { Depth = "0" }, timeout = 20 }
  if not r then return nil end
  if r.status == 404 then return "none" end
  if r.status ~= 207 then return refused(r) end
  return (r.body or ""):match("getcontentlength[^>]*>%s*(%d+)%s*<") or "?"
end

-- ---------------------------------------------------------------- upload

local there = sizeThere()
if not there then return end

-- Kept before each upload: the address, the size of the file then on the server, and the size sent.
-- The file there now is this phone's when it has one of the two sizes: the first when that upload
-- failed, the second when it worked, even if its answer never came.
local keptUrl, keptBefore, keptSent = (store.get("sent") or ""):match("^(%S+) (%S+) (%S+)$")
local ours = keptUrl == target and (there == keptBefore or there == keptSent or there == "?")
if there ~= "none" and not ours and word ~= "replace" then
  return fail("The server already has " .. file, {
    "This phone didn't send it, so it isn't replaced",
    "On a new phone, download it and import it first",
    "To replace it: webdav-backup replace",
    "To keep it: " .. SET_FILE,
  }, "webdav-backup replace")
end

-- Made fresh now. It fails when the backup is too big, or without the Your full backup switch.
-- The error ends the run, so that a run you start offers to allow the switch.
local made, text = pcall(backup.text)
if not made then
  -- Without the place in this file that an error may start with.
  if byTimer then notify("Backup not made", (tostring(text):gsub("^[%w_-]+:%d+: ", ""))) end
  error(text, 0)
end

store.set("sent", target .. " " .. there .. " " .. #text)
-- A large backup takes a while on a slow line: wait up to a minute for the server.
local r = request{ method = "PUT", body = text, contentType = "application/json", timeout = 60 }
if not r then return end
if not r.ok then return refused(r) end

-- A WebDAV server says 201 or 204 once it has stored a file. After any other answer, such as a web
-- page, ask it for the file.
if r.status ~= 201 and r.status ~= 204 then
  local now = sizeThere()
  if not now then return end
  if now ~= tostring(#text) then
    return fail("The server didn't store the backup", {
      "Check the url option: it must be the folder's WebDAV address",
    })
  end
end

log(fmt.color("good", "Backup sent") .. ", " .. size(#text) .. " at " .. os.date("%H:%M"), host .. ": " .. file)
