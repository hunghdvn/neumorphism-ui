import { hostTheme } from '../../core/styles.js';

/**
 * Look and states shared by every button-like component; sizing is each component's own. A
 * neu-button-group turns the host into a flex box, and the base grows to fill it edge to edge.
 * `loading` is only a thing on neu-button; icon buttons ignore a stray attribute.
 * The host resets every --_neu-grp-* variable the group sets: a direct child of a group still gets
 * the group's values (its ::slotted rule is in the outer context and wins over :host), but a button
 * nested deeper, inside some wrapper, stops inheriting them and looks like a standalone button.
 */
const shared = (loading: boolean) => `${hostTheme}
:host { display: inline-block; vertical-align: middle; cursor: pointer; user-select: none; }
:host {
  --_neu-grp-shadow: initial; --_neu-grp-ss: initial; --_neu-grp-se: initial; --_neu-grp-es: initial; --_neu-grp-ee: initial;
  --_neu-grp-block: initial; --_neu-grp-block-min: initial; --_neu-grp-inline: initial; --_neu-grp-inline-min: initial;
}
:host(:disabled), :host([disabled])${loading ? ', :host([loading])' : ''} { cursor: not-allowed; }
.base {
  display: inline-flex; flex: auto; align-items: center; justify-content: center;
  border-start-start-radius: var(--_neu-grp-ss, var(--_neu-rr, var(--_neu-r))); border-start-end-radius: var(--_neu-grp-se, var(--_neu-rr, var(--_neu-r)));
  border-end-start-radius: var(--_neu-grp-es, var(--_neu-rr, var(--_neu-r))); border-end-end-radius: var(--_neu-grp-ee, var(--_neu-rr, var(--_neu-r)));
  background: var(--_neu-bg);
  color: var(--_neu-fg);
  box-shadow: var(--_neu-grp-shadow, var(--_neu-raised));
  transition: box-shadow var(--_neu-dur) ease, color var(--_neu-dur) ease;
}
:host([size='sm']) .base { box-shadow: var(--_neu-grp-shadow, var(--_neu-raised-sm)); }
:host([variant='primary']) .base { color: var(--_neu-accent-c); }
:host([variant='flat']) .base { box-shadow: none; }
:host([variant='flat']:hover:not(:disabled):not([disabled])) .base { box-shadow: var(--_neu-grp-shadow, var(--_neu-raised-sm)); }
:host(:active:not(:disabled):not([disabled])${loading ? ':not([loading])' : ''}) .base, :host(:state(pressed)) .base { box-shadow: var(--_neu-inset-sm); }
:host(:focus-visible) .base { box-shadow: var(--_neu-grp-shadow, var(--_neu-raised)), var(--_neu-focus); }
:host(:disabled) .base, :host([disabled]) .base { box-shadow: none; color: var(--_neu-fg-muted); }
`;

export const buttonBaseStyles = shared(false);

export const buttonStyles = `${shared(true)}
.base { min-block-size: 2.5rem; padding-inline: 1.125rem; font: inherit; font-weight: 600; font-size: 0.9375rem; line-height: 1; }
:host([size='sm']) .base { min-block-size: 2rem; padding-inline: 0.875rem; font-size: 0.8125rem; }
:host([size='lg']) .base { min-block-size: 3rem; padding-inline: 1.5rem; font-size: 1.0625rem; }
.prefix, .suffix { display: inline-flex; }
::slotted([slot='prefix']) { margin-inline-end: 0.5em; }
::slotted([slot='suffix']) { margin-inline-start: 0.5em; }
.spinner {
  display: none; inline-size: 1em; block-size: 1em; margin-inline-start: 0.5em; border-radius: 50%;
  border: 2px solid var(--_neu-accent-soft); border-block-start-color: var(--_neu-accent-c);
  animation: neu-spin 0.8s linear infinite;
}
:host([loading]) .spinner { display: inline-block; }
@keyframes neu-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2.4s; } }
`;
