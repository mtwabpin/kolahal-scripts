-- @title Demo: wallpaper
-- @desc Sets a picture that you share from another app as the wallpaper. Android can't bring the old one back
-- @icon wallpaper
-- @author Kolahal
-- @version 1.0
-- @share image
-- @uses wallpaper
-- @option screen lock|home|both Which screen gets it: the lock screen, the home screen or both
-- @requires 1.14.0
-- @tags demo
--
-- In a photos app, open a picture, tap Share, then Kolahal plugin, then Demo: wallpaper.

if not (event and event.name == "share") then
  log("Nothing to set", "In a photos app, tap Share, then Kolahal plugin, then Demo: wallpaper")
  return
end

local names = { lock = "lock screen", home = "home screen", both = "lock screen and the home screen" }
local screen = names[options.screen] and options.screen or "lock"
wallpaper.set(event.file, { where = screen })
log("Wallpaper set", "On the " .. names[screen])
