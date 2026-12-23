-- @title Demo: add items
-- @desc Adds a todo, a note and a reminder that goes off in two minutes
-- @icon playlist_add
-- @author Kolahal
-- @version 1.0
-- @command
-- @usage [text]
-- @uses add
-- @requires 1.14.0
-- @tags demo
--
-- Try `demo-add`, or `demo-add Buy milk`. Each run adds three items, all marked demo. A plugin can only
-- add them, so delete them by hand in Todo, Notes and Reminders.

local text = argline ~= "" and argline or "Try the demo"

-- Due in an hour. The #demo in the text becomes a tag, as when you type it.
local todo = todos.add(text .. " #demo", {
  description = "Added by the plugin demo-add",
  due = os.time() + 3600,
})

local note = notes.add("- Added by the plugin demo-add\n- At " .. os.date("%H:%M"), { title = "Demo: " .. text })

local at = os.time() + 120
local reminder = reminders.add("Demo: " .. text, at)

log("Added a todo, a note and a reminder",
  "The reminder goes off at " .. os.date("%H:%M", at) .. "\nTheir ids: " .. todo .. ", " .. note .. ", " .. reminder)
