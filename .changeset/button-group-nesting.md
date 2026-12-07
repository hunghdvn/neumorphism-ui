---
'@neumorphism-ui/elements': minor
---

`neu-button-group` no longer leaks its merging into buttons nested deeper than its direct
children. Before, a `neu-button` or `neu-icon-button` anywhere inside a grouped element (a menu, a
wrapper `<div>`) lost its shadow and corners, and an icon button could stretch.

Migration: a button wrapped in another element, such as
`<neu-button-group><span title="…"><neu-button>`, used to join the group by accident and now
shows as a standalone button. Make the button a direct child of the group; for a hover hint, put
`title` on the button itself.
