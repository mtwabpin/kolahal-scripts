-- github-backup.lua — your full backup, kept in a private GitHub repository, once a day.
-- @command
-- @desc Keeps your full backup in a private GitHub repository once a day, or now with github-backup: each backup is a commit. It has your notes, to-dos, reminders, the log, settings and other plugins' data
-- @title GitHub backup
-- @icon cloud_upload
-- @author Kolahal
-- @version 1.1
-- @requires 1.12.0
-- @every 1d
-- @notify
-- @uses backup
-- @option repo "" Your private repository for the backup, as owner/name, such as you/kolahal-backup
-- @option file kolahal-backup.json The backup's file name in the repository
-- @secret GITHUB_TOKEN api.github.com A fine-grained token with Contents read and write on that repository only
-- @connects api.github.com
-- @service GitHub
-- @terms https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
-- @tags backup, github
--
-- Sends the same file as Settings → Backup → Export everything to a private repository on GitHub.
-- Each backup is a commit, so the repository's history keeps the older ones. The backup has your
-- notes, to-dos, reminders, the log (without notifications and calls), settings and what other
-- plugins keep: it refuses a repository that isn't private, and a company's internal one, which
-- every member can read. Talks to: api.github.com only.
--
-- To set it up:
--   1. On GitHub, make a new private repository, such as kolahal-backup, with a README
--      (Add a README file), so that it isn't empty.
--   2. plugin set github-backup repo you/kolahal-backup
--   3. Make a token: GitHub → Settings → Developer settings → Fine-grained tokens → Generate new
--      token. Repository access: Only select repositories, that one. Permissions: Contents, Read
--      and write. Set it as GITHUB_TOKEN: Plugins → github-backup → Secrets.
--   4. Switch the plugin on, with Your full backup. It runs once a day.
--
--   github-backup           send the backup now
--
-- A run by its timer says in a notification when the backup couldn't be made or sent; a run you start
-- says it in the log. A token has an expiry date: when it runs out, make a new one.
--
-- It uses GitHub's Git data API (a blob, a tree, a commit, then the branch), which takes the file
-- as text: the file API would need it in Base64.

local TOKEN = "GITHUB_TOKEN"
local API = "https://api.github.com"
local SET_REPO = "plugin set github-backup repo you/kolahal-backup"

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

-- A part of an address: letters, digits and - . _ ~ as they are, the rest %XX.
local function encoded(part)
  return (part:gsub("[^%w%-%._~]", function(c) return string.format("%%%02X", c:byte()) end))
end

-- A branch in a ref's path: each part encoded, the / between them kept (feature/x).
local function refPath(branch)
  return (branch:gsub("[^/]+", encoded))
end

if argline and argline:match("%S") then
  return log(fmt.color("muted", "Usage: github-backup"), "Sends your full backup now")
end

-- ---------------------------------------------------------------- settings

local repo = (options.repo or ""):gsub("^%s+", ""):gsub("%s+$", "")
if repo == "" then
  return fail("No repository set", { "Set it: " .. SET_REPO }, SET_REPO)
end
local owner, name = repo:match("^([%w%-]+)/([%w%-%._]+)$")
if not owner then
  return fail(repo .. " isn't a repository", { "As owner/name: " .. SET_REPO }, SET_REPO)
end

local file = (options.file or ""):gsub("^%s+", ""):gsub("%s+$", "")
-- Empty only when you emptied it: the option's own default is the name.
if file == "" then
  return fail("No file name set", { "Set the file option: Plugins → github-backup → Options" })
end
if file:find("/", 1, true) then
  return fail("The file name can't have a /", { "The file goes at the top of the repository" })
end

local token = secrets.get(TOKEN)
if not token then
  return fail("Set GITHUB_TOKEN", {
    "Plugins → github-backup → Secrets",
    "A fine-grained token with Contents read and write on " .. repo,
  }, "plugin secret github-backup " .. TOKEN)
end

-- ---------------------------------------------------------------- GitHub

local base = API .. "/repos/" .. encoded(owner) .. "/" .. encoded(name)

-- One call of GitHub's API: its answer, decoded, or nil and a line that says what went wrong.
local function call(method, path, body, timeout)
  local sent, r = pcall(http.request, {
    url = base .. path,
    method = method,
    body = body,
    headers = {
      Authorization = "Bearer " .. token,
      Accept = "application/vnd.github+json",
      ["X-GitHub-Api-Version"] = "2022-11-28",
    },
    timeout = timeout or 20,
  })
  if not sent then return nil, "Couldn't reach GitHub", tostring(r) end
  local ok, data = pcall(json.decode, r.body or "")
  if r.ok then return ok and data or {} end
  local message = ok and type(data) == "table" and data.message or nil
  return nil, "HTTP " .. r.status .. " from GitHub", message, r.status
end

-- A failed call, with a hint for what its status usually means.
local function failed(what, line, message, status)
  local hints = {}
  if message then hints[#hints + 1] = message end
  if status == 401 then
    hints[#hints + 1] = "The token is wrong or has run out: set GITHUB_TOKEN again"
  elseif status == 403 or status == 404 then
    hints[#hints + 1] = "Check the repo option, and that the token has Contents read and write on " .. repo
  elseif status and status >= 300 and status < 400 then
    -- Kolahal doesn't follow a redirect with a change to the branch.
    hints[#hints + 1] = "The repository may have a new name: set the repo option to it"
  end
  fail(line .. " (" .. what .. ")", hints)
end

local info, line, message, status = call("GET", "")
if not info then return failed("the repository", line, message, status) end
-- A backup holds your notes and the rest: never in a repository anyone can read. An internal one,
-- which a company's members can read, counts as private too: only its visibility tells them apart.
if info.private ~= true or (info.visibility or "private") ~= "private" then
  return fail(repo .. " isn't private", { "Make it private on GitHub (Settings → Danger Zone), or pick another" })
end
local branch = info.default_branch or "main"

local ref
ref, line, message, status = call("GET", "/git/ref/heads/" .. refPath(branch))
if not ref then
  if status == 409 then
    return fail(repo .. " is empty", { "Add a file on GitHub first, such as a README" })
  end
  return failed("its branch " .. branch, line, message, status)
end
local parent = ref.object and ref.object.sha
local commit
commit, line, message, status = call("GET", "/git/commits/" .. tostring(parent))
if not commit then return failed("its last commit", line, message, status) end

-- Made fresh now. It fails when the backup is too big, or without the Your full backup switch.
-- The error ends the run, so that a run you start offers to allow the switch.
local ready, text = pcall(backup.text)
if not ready then
  -- Without the place in this file that an error may start with.
  if byTimer then notify("Backup not made", (tostring(text):gsub("^[%w_-]+:%d+: ", ""))) end
  error(text, 0)
end

-- The file as text (UTF-8), then a tree with it in place of the old one, a commit, and the branch.
-- A large backup takes a while on a slow line: its upload waits up to a minute.
local blob
blob, line, message, status = call("POST", "/git/blobs", { content = text, encoding = "utf-8" }, 60)
if not blob then return failed("the file", line, message, status) end
local tree
tree, line, message, status = call("POST", "/git/trees", {
  base_tree = commit.tree.sha,
  tree = { { path = file, mode = "100644", type = "blob", sha = blob.sha } },
})
if not tree then return failed("the tree", line, message, status) end
local made
made, line, message, status = call("POST", "/git/commits", {
  message = "Backup " .. os.date("%Y-%m-%d %H:%M"),
  tree = tree.sha,
  parents = { parent },
})
if not made then return failed("the commit", line, message, status) end
local moved
moved, line, message, status = call("PATCH", "/git/refs/heads/" .. refPath(branch), { sha = made.sha, force = false })
if not moved then
  if status == 422 then
    return fail("The branch moved meanwhile", { "Nothing was lost: the next run sends it again" })
  end
  return failed("the branch " .. branch, line, message, status)
end

log(fmt.color("good", "Backup sent") .. ", " .. size(#text) .. " at " .. os.date("%H:%M"), repo .. ": " .. file)
