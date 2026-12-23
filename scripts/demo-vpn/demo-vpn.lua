-- @title Demo: VPN
-- @desc Writes a line in the log when a VPN goes on and when it goes off
-- @icon vpn_key
-- @author Kolahal
-- @version 1.0
-- @on vpn
-- @requires 1.15.0
-- @tags demo, vpn
--
-- Turn your VPN off or on: the line comes about 3 seconds later. A VPN that is back within that time
-- writes none. Run it yourself, and it says whether a VPN is on now.

if event and event.name == "vpn" then
  log(event.on and "The VPN is on" or "The VPN is off")
else
  log(device.vpn() and "A VPN is on now" or "No VPN is on now")
end
