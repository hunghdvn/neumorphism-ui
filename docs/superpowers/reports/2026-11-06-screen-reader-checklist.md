# Screen reader checklist: neu-select and neu-radio-group

Manual check required by the risk table in section 16 of the spec
(`docs/superpowers/specs/2026-10-01-neumorphism-ui-v1-design.md`). Run it before the 1.0 release.

## Setup

Run the whole checklist once per combination:

| Run | Screen reader | Browser | OS |
| --- | --- | --- | --- |
| A | NVDA | Firefox | Windows |
| B | NVDA | Chrome | Windows |
| C | VoiceOver | Safari | macOS |

- Page: the examples app, or any page with the markup below. Record the date, the exact versions
  and the tester at the top of each run.
- Each row is an action, the announcement to expect, and a box. Tick the box only when what you hear
  matches. Announcement wording differs between readers (for example "collapsed" vs "closed",
  "2 of 3" vs "2 of 3 items"); judge the content, not the exact words. Write any difference or defect
  under the row.
- Keys are Windows names. On macOS use the VoiceOver equivalents; Alt+Down is Option+Down.
- With NVDA, leave browse mode before keys (Tab to the control puts focus mode on by itself; if it
  does not, press NVDA+Space).

```html
<neu-select label="Fruit" name="fruit" value="apple">
  <neu-option value="apple">Apple</neu-option>
  <neu-option value="banana">Banana</neu-option>
  <neu-option value="cherry" disabled>Cherry</neu-option>
  <neu-option value="date">Date</neu-option>
</neu-select>

<neu-radio-group label="Size" name="size" value="md">
  <neu-radio value="sm">Small</neu-radio>
  <neu-radio value="md">Medium</neu-radio>
  <neu-radio value="lg" disabled>Large</neu-radio>
  <neu-radio value="xl">Extra large</neu-radio>
</neu-radio-group>
```

How neu-select works, for reference: it is the APG select-only combobox. Focus stays on the
combobox; the listbox is a popover inside the select's shadow root; the active option is exposed
through `aria-activedescendant`.

## 1. neu-select

### 1.1 Reaching the control

- [ ] Tab to the select. Expect: "Fruit, combobox, collapsed, Apple" (name, role, state, value).
- [ ] Move through the page with Shift+Tab and Tab. Expect: the select is announced the same way
      each time, and focus does not jump elsewhere.

### 1.2 Open and close

- [ ] Down (closed). Expect: "expanded"; the current option, "Apple, 1 of 4", is announced.
- [ ] Alt+Down (closed). Expect: the same as plain Down.
- [ ] Escape. Expect: "collapsed"; the value is still Apple; focus stays on the select.
- [ ] Up (closed). Expect: it opens.
- [ ] Enter (closed). Expect: it opens.
- [ ] Space (closed). Expect: it opens.
- [ ] Home (closed). Expect: it opens with the first enabled option active ("Apple, 1 of 4").
- [ ] End (closed). Expect: it opens with the last enabled option active ("Date, 4 of 4").
- [ ] Click the select with the mouse while the reader runs. Expect: "expanded" is announced and
      the listbox is reachable with the keys below.
- [ ] Open, then click outside. Expect: it closes and "collapsed" is announced.

### 1.3 Moving through the options (open)

- [ ] Down. Expect: "Banana, 2 of 4"; focus is still on the combobox (no "listbox" focus change).
- [ ] Down again. Expect: Cherry is skipped; "Date, 4 of 4".
- [ ] Down on the last option. Record what happens (the active option should stay on the last one;
      note any announcement).
- [ ] Up. Expect: "Banana, 2 of 4" (Cherry skipped on the way back).
- [ ] Home. Expect: "Apple, 1 of 4".
- [ ] End. Expect: "Date, 4 of 4".
- [ ] PageDown. Expect: it moves by up to 10, so it lands on the last enabled option.
- [ ] PageUp. Expect: it lands on the first enabled option.
- [ ] Hover an option with the mouse while the reader runs. Expect: the listbox does not scroll by
      itself and the announcement does not change focus.

### 1.4 Choosing

- [ ] Open, Down to Banana, Enter. Expect: it closes ("collapsed"); the value is announced as
      "Banana".
- [ ] Open, Down to Date, Space. Expect: it chooses Date and closes; "Date" is announced.
- [ ] Open, Down to Banana, Escape. Expect: it closes with the previous value kept (Date); Banana
      is not chosen.
- [ ] Open, Up to Banana, Tab. Expect: Banana is chosen and focus moves to the next control.
- [ ] Open, Up to Apple, Alt+Up. Expect: Apple is chosen and it closes; focus stays on the select.
- [ ] Click an option with the mouse. Expect: it is chosen, it closes, the new value is announced.
- [ ] After any choice, check that `change` fired once (the page log or devtools).

### 1.5 Typeahead

- [ ] Closed, type "b". Expect: it opens with "Banana" active and announced.
- [ ] On a keyboard layout with AltGr characters (for example Polish), type one that starts an
      option label (e.g. "ą" with AltGr+A for an option "Ąbel"). Expect: it opens on the matching option.
- [ ] Open, type "d". Expect: "Date, 4 of 4" becomes active.
- [ ] Open, type "c". Expect: nothing matches an enabled option (Cherry is disabled), so the active
      option does not change.
- [ ] Open, type "ba" quickly. Expect: still Banana (the prefix is built across keystrokes).
- [ ] Type a character, wait over one second, type another. Expect: the second starts a new search.

### 1.6 Disabled option

- [ ] Navigate across Cherry with Up and Down. Expect: it is never active and never announced as
      selectable.
- [ ] Click Cherry with the mouse. Record what happens (whether it is chosen, whether the listbox
      closes).
- [ ] Browse the listbox content with the reader's own commands. Expect: Cherry is announced as
      "unavailable" (or "dimmed", "disabled").
- [ ] Put `disabled` on the select. Expect: Tab skips it, or the reader announces "unavailable".
      Down and Alt+Down do nothing.

### 1.7 Required and invalid

Use `<neu-select label="Fruit" name="fruit" required>` with no value, inside a `<form>`.

- [ ] Tab to the select. Expect: "Fruit, combobox, collapsed, required" (and a blank or placeholder
      value).
- [ ] Press Enter on a button that submits the form with the select empty. Expect: the select
      becomes invalid. Record what is announced when focus lands on it (the validation message, and
      whether any "invalid" wording is spoken).
- [ ] Choose an option, then re-check. Record what is announced now.
- [ ] Submit the form with `required` and no value, then Tab back to the select. Record what is
      announced.

From 1.1 the combobox carries `aria-invalid` while the error is shown: expect no "invalid" on the
first Tab, "invalid" (with the validation message) after the failed submit, and none after choosing.

### 1.8 Label from the slot

Use `<neu-select name="fruit"><span slot="label">Favorite fruit</span> ...options</neu-select>` with
no `label` attribute.

- [ ] Tab to the select. Expect: "Favorite fruit, combobox, collapsed, ..." (the slotted text is the
      accessible name).
- [ ] Change the slotted text at runtime. Expect: the next time the select is focused, the new text
      is announced.
- [ ] Give the select both a `label` attribute and a slotted label. Expect: record which one is
      announced (the result must be one stable name, not both concatenated).

## 2. neu-radio-group

### 2.1 Entering the group

- [ ] Tab into the group with "Medium" checked. Expect: "Size, radio group" then "Medium, radio
      button, checked, 2 of 4" (the group name is announced when entering).
- [ ] Tab again. Expect: focus leaves the group (only one radio is tabbable).
- [ ] Shift+Tab back into the group. Expect: it lands on Medium again.
- [ ] Remove the value so nothing is checked, then Tab in. Expect: focus lands on the first enabled
      radio ("Small, radio button, not checked, 1 of 4").

### 2.2 Arrow keys

- [ ] Right (or Down) from Medium. Expect: Large is disabled, so it is skipped; "Extra large, radio
      button, checked, 4 of 4". The arrow both moves focus and selects.
- [ ] Right (or Down) from the last radio. Expect: it wraps to "Small, radio button, checked, 1 of 4".
- [ ] Left (or Up) from Small. Expect: it wraps to "Extra large, checked".
- [ ] Left from Extra large. Expect: Large is skipped; "Medium, checked, 2 of 4".
- [ ] Check that `change` fired once per move and the group value matches what was announced.
- [ ] Use a group with no value. Tab into it. Expect: focus lands on the first enabled radio, which
      is not checked. Press Space. Expect: it becomes checked and is announced "checked".

### 2.3 Disabled radio

- [ ] Arrow across Large in both directions. Expect: it is never focused or checked.
- [ ] Click Large. Expect: nothing happens.
- [ ] Browse to Large with the reader's own commands. Expect: "Large, radio button, unavailable,
      not checked, 3 of 4" (position counts include the disabled radio).
- [ ] Put `disabled` on the whole group. Expect: Tab skips it, or the reader announces
      "unavailable" for each radio.

### 2.4 Group name

- [ ] Group with `label="Size"`. Expect: entering the group announces "Size, radio group".
- [ ] Group with no `label` attribute and `<span slot="label">Shirt size</span>`. Expect: "Shirt size,
      radio group" (the accessible name follows the slotted text).
- [ ] Change the slotted text at runtime. Expect: the next entry announces the new text.
- [ ] Group with neither. Expect: record what is announced ("radio group" with no name is the
      accepted result; no crash, no stale text).
- [ ] Radios do not repeat the group name in their own announcement (each says only its own text).

### 2.5 Required and invalid

- [ ] `required` group, nothing checked, Tab in. Expect: "Size, radio group, required".
- [ ] Submit the form with nothing checked. Record what is announced on focus (the validation
      message, and whether any "invalid" wording is spoken). From 1.1 the group is invalid only after
      the failed submit, so the first Tab in must not say "invalid".
- [ ] Check a radio. Record what is announced now.

## 3. Invalid state of every form control (1.1)

From 1.1 every form control is exposed as invalid exactly while its error is shown
(`:state(user-invalid)`), on the element that has focus. Chromium's accessibility tree was checked
by script (`docs/superpowers/reports/2026-12-06-invalid-state-pass.md`); this section checks what
readers actually say. Use the form in `docs/superpowers/reports/invalid-state/components.html`
(text field, textarea, number field, select, checkbox and radio group are required and empty; the
switch and the slider get a custom error from the page's script).

- [ ] Tab through every control before submitting. Expect: no "invalid" on any of them, not even the
      required empty ones.
- [ ] Press Enter on Send. Focus moves to the first invalid control. Tab through all eight. Expect:
      each says "invalid" (or "invalid entry"), and the text controls and the select also read their
      error text.
- [ ] Fix each control (type a value, choose, check; for the switch and the slider run
      `setCustomValidity('')` in the console), then Tab through again. Expect: no "invalid".
- [ ] Slider: with its custom error, press an arrow key, then Tab away and back. Expect: "invalid",
      and a red ring around the track on screen.

## 4. Result

For each run (A, B, C) record:

| Section | Pass | Fail | Notes |
| --- | --- | --- | --- |
| 1.1 Reaching the control | | | |
| 1.2 Open and close | | | |
| 1.3 Moving | | | |
| 1.4 Choosing | | | |
| 1.5 Typeahead | | | |
| 1.6 Disabled option | | | |
| 1.7 Required and invalid | | | |
| 1.8 Label from the slot | | | |
| 2.1 Entering the group | | | |
| 2.2 Arrow keys | | | |
| 2.3 Disabled radio | | | |
| 2.4 Group name | | | |
| 2.5 Required and invalid | | | |
| 3. Invalid state (1.1) | | | |

A failed row is a bug against the component only when the same key sequence is announced correctly
by the equivalent native control (`<select>`, `<input type="radio">`) on the same reader and browser.
If native also differs, record it as a reader quirk and do not change the component.
