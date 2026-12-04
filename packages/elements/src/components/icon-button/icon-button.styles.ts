import { buttonBaseStyles } from '../button/button.styles.js';

/**
 * --_neu-ib-size is the square box. Once defined, a neu-button-group can stretch it across the
 * group's axis through --_neu-grp-block / --_neu-grp-inline, never below that size: the group's
 * --_neu-grp-*-min flag (1) turns the size into a minimum. Outside a group the flag is undefined,
 * so the min-* declaration is invalid at computed-value time and min sizes stay auto, as in 1.0.0:
 * page CSS can still make the button smaller. Not before upgrade: a server-rendered host's
 * :host(:not(:defined)) rule forces min-block-size to auto with !important, so a stretchable host
 * would collapse to its icon.
 */
export const iconButtonStyles = `${buttonBaseStyles}
:host { --_neu-ib-size: 2.5rem; inline-size: var(--_neu-ib-size); block-size: var(--_neu-ib-size); }
:host(:defined) {
  inline-size: var(--_neu-grp-inline, var(--_neu-ib-size)); block-size: var(--_neu-grp-block, var(--_neu-ib-size));
  min-inline-size: calc(var(--_neu-grp-inline-min) * var(--_neu-ib-size)); min-block-size: calc(var(--_neu-grp-block-min) * var(--_neu-ib-size));
}
:host([size='sm']) { --_neu-ib-size: 2rem; }
:host([size='lg']) { --_neu-ib-size: 3rem; }
.base { inline-size: 100%; block-size: 100%; --_neu-rr: 50%; }
:host([shape='square']) .base { --_neu-rr: var(--_neu-r); }
.icon { display: block; inline-size: 1.125rem; block-size: 1.125rem; contain: paint; }
:host([size='sm']) .icon { inline-size: 1rem; block-size: 1rem; }
:host([size='lg']) .icon { inline-size: 1.375rem; block-size: 1.375rem; }
.icon svg { display: block; inline-size: 100%; block-size: 100%; }
`;
