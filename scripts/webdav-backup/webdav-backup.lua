-- webdav-backup.lua — your full backup, sent to a WebDAV folder once a day.
-- @command
-- @desc Sends your full backup to a WebDAV folder (Nextcloud, ownCloud, many NAS boxes) once a day, or now with webdav-backup. It has your notes, to-dos, reminders, the log, settings and other plugins' data
-- @title WebDAV backup
-- @icon cloud_upload
-- @author Kolahal
-- @version 1.0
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
--
-- A run by its timer says in a notification when the backup couldn't be sent; a run you start
-- says it in the log.

local PASSWORD = "WEBDAV_PASSWORD"
local SET_URL = "plugin set webdav-backup url https://cloud.example.com/remote.php/dav/files/you/Backups/"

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

if argline and argline:match("%S") then
  return log(fmt.color("muted", "Usage: webdav-backup"), "Sends your full backup now")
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

-- ---------------------------------------------------------------- upload

-- The folder and the name, with exactly one slash between them.
local target = folder:gsub("/+$", "") .. "/" .. encoded(file)

-- Made fresh now. Without the Your full backup switch, the run stops here with an error.
local text = backup.text()

-- A large backup takes a while on a slow line: wait up to a minute for the server.
local sent, r = pcall(http.request, {
  url = target,
  method = "PUT",
  body = text,
  contentType = "application/json",
  -- Kolahal fills in the password and makes the Basic sign-in itself: the plugin never sees it.
  auth = { user = user, password = password },
  timeout = 60,
})
if not sent then
  return fail("Couldn't reach " .. host, { tostring(r) })
end

if r.ok then
  return log(fmt.color("good", "Backup sent") .. ", " .. size(#text) .. " at " .. os.date("%H:%M"), host .. ": " .. file)
end

local hint
if r.status == 401 or r.status == 403 then
  hint = "Check the user option and the app password in WEBDAV_PASSWORD"
elseif r.status == 404 or r.status == 409 then
  hint = "The folder must exist: make it on the server first"
else
  hint = "Try again later, or check the server"
end
fail("HTTP " .. r.status .. " from " .. host, { hint })
