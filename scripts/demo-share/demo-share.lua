-- @title Demo: share
-- @desc Takes text, a link or a picture that you share from another app, and says what it got
-- @icon share
-- @author Kolahal
-- @version 1.0
-- @share text, link, image
-- @uses add
-- @notify
-- @requires 1.14.0
-- @tags demo
--
-- In another app, tap Share, then Kolahal plugin, then Demo: share. For text and links it sends a
-- notification, whose buttons add what you shared as a todo or a note.

-- A button carries 200 characters at most, so the text waits in the store, under one of 20 numbers.
local function keep(item)
  local n = (tonumber(store.get("last")) or 0) % 20 + 1
  store.set("last", n)
  store.set("item" .. n, json.encode(item))
  return n
end

if event and event.name == "share" then
  if event.kind == "image" then
    log("Got a picture", event.text or event.title or "No text came with it")
    return
  end
  local n = keep({ text = event.text, url = event.url, title = event.title })
  local buttons = {
    { label = "Add todo", args = "todo " .. n },
    { label = "Add note", args = "note " .. n },
  }
  if event.url then buttons[3] = { label = "Open", url = event.url } end
  log(event.kind == "link" and "Got a link" or "Got text", event.title or event.text, { url = event.url })
  notify(event.kind == "link" and "Keep this link?" or "Keep this text?", event.title or event.text, { actions = buttons })
elseif event and event.name == "notification-action" then
  local item = json.decode(store.get("item" .. args[2]) or "null")
  if not item then
    log("That share is gone", "The last 20 are kept")
  elseif args[1] == "todo" then
    todos.add(item.title or item.url or "Shared text", { description = item.text, tags = { "demo" } })
    log("Added a todo")
  else
    notes.add(item.text, { title = item.title })
    log("Added a note")
  end
else
  log("Nothing to show", "In another app, tap Share, then Kolahal plugin, then Demo: share")
end
