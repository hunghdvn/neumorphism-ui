---
'@neumorphism-ui/elements': minor
---

Every form control (`neu-text-field`, `neu-textarea`, `neu-number-field`, `neu-checkbox`,
`neu-switch`, `neu-radio-group`, `neu-slider` and `neu-select`) now has `setCustomValidity()`, with
the same semantics as a native control: a non-empty message makes the control invalid with that
message until it is cleared with `''`. The error shows by the usual rules of
`:state(user-invalid)`; call `reportValidity()` to show it at once.

Screen readers now hear "invalid" exactly while the error is shown (`:state(user-invalid)`), on
the element that has focus. Before, it depended on the browser: Chromium, for example, exposed an
empty required radio group as invalid from page load, and never exposed a text field or a select
as invalid.

A disabled control, or one in a disabled fieldset, no longer shows an error.

`neu-slider` shows a red ring while its error is shown, like `neu-switch`.
