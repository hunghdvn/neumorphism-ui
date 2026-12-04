---
'@neumorphism-ui/elements': patch
---

Inserting many radios into a `neu-radio-group` is no longer quadratic. A connecting radio that can neither be the selected one nor take the Tab stop now updates only itself, instead of resyncing the whole group. Every radio and the form value are still right as soon as each radio is inserted.
