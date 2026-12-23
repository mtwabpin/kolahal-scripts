// @title Demo: buttons
// @desc Sends a notification with three buttons: two run the plugin again, one opens a page
// @icon notifications
// @author Kolahal
// @version 1.0
// @command
// @notify
// @requires 1.14.0
// @tags demo
//
// Run `demo-buttons`. Done writes a line in the log, Again sends the next notification, and Open opens
// Kolahal's website. Done and Again take the notification away, and Kolahal doesn't open.

function send(n) {
  const sent = notify(`Demo notification ${n}`, "Try its buttons", {
    actions: [
      { label: "Done", args: `done ${n}` },
      { label: "Again", args: `again ${n + 1}` },
      { label: "Open", url: "https://mtwabpin.github.io/kolahal/" },
    ],
  });
  if (!sent) log("No notification was sent", "Allow notifications for Demo: buttons in Plugins, and for Kolahal in Android's settings");
}

if (event && event.name === "notification-action") {
  if (args[0] === "again") send(Number(args[1]));
  else log(`You tapped ${event.label}`, `On notification ${args[1]}`);
} else {
  send(1);
}
