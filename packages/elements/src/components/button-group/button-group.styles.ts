import { hostTheme } from '../../core/styles.js';

/**
 * Merging is pure CSS: the group sets --_neu-grp-* on its slotted buttons, which read them. The
 * outer corners go to the first and last rendered children. Slotted buttons become flex boxes
 * whose base grows, so a stretched button is filled edge to edge (this outer ::slotted rule wins
 * over the button's own :host display). Both rules skip the same children that never render.
 * Stretching across the group's axis is opt-in, like merging: the group sets --_neu-grp-block
 * (horizontal) or --_neu-grp-inline (vertical) to auto on its slotted children, with a
 * --_neu-grp-*-min flag of 1 that makes the child's own size its minimum. Only a child that reads
 * them (neu-icon-button and its subclasses) gives up its fixed size; other children keep theirs.
 * Each orientation clears the other axis's variables, so a group nested in a group does not
 * inherit the outer one's axis.
 */
export const buttonGroupStyles = `${hostTheme}
:host { display: inline-flex; vertical-align: middle; }
.base { display: inline-flex; border-radius: var(--_neu-r); box-shadow: var(--_neu-raised); }
:host([orientation='vertical']) .base { flex-direction: column; }
::slotted(*) { --_neu-grp-shadow: 0 0 transparent; --_neu-grp-ss: 0; --_neu-grp-se: 0; --_neu-grp-es: 0; --_neu-grp-ee: 0; }
::slotted(:not([hidden], template, script, style)) { display: flex; }
::slotted(:focus-visible) { position: relative; z-index: 1; }
:host(:not([orientation='vertical'])) ::slotted(*) { --_neu-grp-block: auto; --_neu-grp-block-min: 1; --_neu-grp-inline: initial; --_neu-grp-inline-min: initial; }
:host([orientation='vertical']) ::slotted(*) { --_neu-grp-inline: auto; --_neu-grp-inline-min: 1; --_neu-grp-block: initial; --_neu-grp-block-min: initial; }
:host(:not([orientation='vertical'])) ::slotted(:nth-child(1 of :not([hidden], template, script, style))) { --_neu-grp-ss: var(--_neu-r); --_neu-grp-es: var(--_neu-r); }
:host(:not([orientation='vertical'])) ::slotted(:nth-last-child(1 of :not([hidden], template, script, style))) { --_neu-grp-se: var(--_neu-r); --_neu-grp-ee: var(--_neu-r); }
:host([orientation='vertical']) ::slotted(:nth-child(1 of :not([hidden], template, script, style))) { --_neu-grp-ss: var(--_neu-r); --_neu-grp-se: var(--_neu-r); }
:host([orientation='vertical']) ::slotted(:nth-last-child(1 of :not([hidden], template, script, style))) { --_neu-grp-es: var(--_neu-r); --_neu-grp-ee: var(--_neu-r); }
`;
