---
'graphiql': patch
'@graphiql/react': minor
---

Make keyboard shortcuts discoverable again. The prettify, merge, copy, and save tooltips in the tab strip show their shortcut, as the Run button does, and a keyboard button in the activity rail opens the Short Keys dialog, which nothing could open since 6.0. `ActivityRail` takes `onShortKeysClick` and `shortKeysButtonRef` for that button. On Windows and Linux, prettify, merge, and copy are now bound to Shift+Ctrl, as shown, rather than to Shift with the Windows/Super key.
