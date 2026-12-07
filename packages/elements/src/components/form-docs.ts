import type { MemberDoc, MethodDoc } from '../core/define.js';

/** The form API every form control shares; docs only, so it stays out of the core bundle. */
export const formControlMembers: readonly MemberDoc[] = [
  {
    name: 'form',
    type: 'HTMLFormElement | null',
    readonly: true,
    description: 'The form the control belongs to, or null.',
  },
  {
    name: 'validity',
    type: 'ValidityState',
    readonly: true,
    description: 'The validity state of the control.',
  },
  {
    name: 'validationMessage',
    type: 'string',
    readonly: true,
    description: 'The message for the current error, or "" when the control is valid.',
  },
  {
    name: 'willValidate',
    type: 'boolean',
    readonly: true,
    description:
      'Whether the control takes part in constraint validation; false while it is disabled.',
  },
];

/** The validation methods every form control shares. */
export const formControlMethods: readonly MethodDoc[] = [
  {
    name: 'checkValidity',
    parameters: [],
    return: 'boolean',
    description:
      'Returns whether the control is valid; when it is not, fires invalid without showing the error.',
  },
  {
    name: 'reportValidity',
    parameters: [],
    return: 'boolean',
    description: 'Like checkValidity(); when the control is invalid, also shows the error.',
  },
  {
    name: 'setCustomValidity',
    parameters: [
      {
        name: 'message',
        type: 'string',
        description: 'The error message; "" clears the custom error.',
      },
    ],
    return: 'void',
    description:
      'Sets a custom error message; a non-empty message makes the control invalid until it is cleared with "". The error shows once the control may show errors (after interaction, a submit attempt or reportValidity()).',
  },
];

/** The text-selection methods the text controls share. */
export const textControlMethods: readonly MethodDoc[] = [
  {
    name: 'focus',
    parameters: [{ name: 'options', type: 'FocusOptions', optional: true }],
    return: 'void',
    description:
      'Focuses the inner input without selecting its text; the caret stays where it was.',
  },
  {
    name: 'select',
    parameters: [],
    return: 'void',
    description: 'Selects all text in the inner input.',
  },
  {
    name: 'setSelectionRange',
    parameters: [
      { name: 'start', type: 'number' },
      { name: 'end', type: 'number' },
      { name: 'direction', type: "'forward' | 'backward' | 'none'", optional: true },
    ],
    return: 'void',
    description: 'Sets the text selection in the inner input.',
  },
];
