import { composing } from './dom.js';
import { NeuElement } from './neu-element.js';

/** Forms the user is trying to submit during the current task (click on a submitter, or Enter). */
const submitAttempts = new WeakSet<HTMLFormElement>();
let watching = false;

/** Records that the user is trying to submit `form` in this task, so validation errors may show. */
export function markSubmitAttempt(form: HTMLFormElement): void {
  submitAttempts.add(form);
  // Validation runs in the same task as the click/keydown/submit; forget the attempt afterwards.
  setTimeout(() => submitAttempts.delete(form), 0);
}

/**
 * A static brand on button-like classes whose type="submit" submits their form (NeuButton), so
 * subclasses count under any tag. Symbol.for: two copies of the library on one page agree.
 */
export const SUBMITS = Symbol.for('neu-ui.submits');

/** A button that submits its form when activated: native submit buttons and branded ones with type=submit. */
export function isSubmitButton(el: Element): boolean {
  if (el instanceof HTMLButtonElement) return el.type === 'submit';
  if (el instanceof HTMLInputElement) return el.type === 'submit' || el.type === 'image';
  return (
    (el.constructor as { [SUBMITS]?: unknown })[SUBMITS] === true &&
    (el as Element & { type?: unknown }).type === 'submit'
  );
}

/** The form owner of a control (its `form` property), which also covers form="id" association. */
function formOf(node: EventTarget): HTMLFormElement | null {
  const form = (node as { form?: unknown }).form;
  return form instanceof HTMLFormElement ? form : null;
}

/**
 * One capture listener pair on document sees every submit attempt: submitters outside their form
 * (form="id") and forms inside open shadow roots included. The composed path is walked rather than
 * the retargeted event.target, which would hide a control inside a shadow root from the document.
 */
function watchSubmitAttempts(): void {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  document.addEventListener(
    'click',
    (event) => {
      for (const node of event.composedPath()) {
        if (!(node instanceof Element) || !isSubmitButton(node)) continue;
        const form = formOf(node);
        if (form) markSubmitAttempt(form);
        return;
      }
    },
    { capture: true },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      // Only a native input submits on Enter (neu text/number fields use their inner input); Enter
      // in a textarea, select or switch is no attempt and must not reveal untouched fields.
      if (
        event.key !== 'Enter' ||
        composing(event) ||
        !(event.composedPath()[0] instanceof HTMLInputElement)
      )
        return;
      for (const node of event.composedPath()) {
        // Not document or window: their named properties make `.form` a <form id|name="form">.
        if (!(node instanceof Element)) continue;
        const form = formOf(node);
        if (form) {
          markSubmitAttempt(form);
          return;
        }
      }
    },
    { capture: true },
  );
}

/** Base for every control that has a value (spec §6.6). */
export abstract class FormControlElement extends NeuElement {
  static formAssociated = true;
  private interacted = false;
  /** The message set with setCustomValidity(); '' when there is none. */
  protected customMessage = '';

  constructor() {
    super();
    watchSubmitAttempts();
    // Not invalid to assistive technology until the error shows, whatever the engine infers.
    // Runs before subclass fields exist: overrides may only use what NeuElement set up (ref()).
    this.exposeInvalid(false);
    // A failed submit attempt fires `invalid`; so does form.checkValidity(), which must stay silent.
    this.addEventListener('invalid', () => {
      const form = this.internals.form;
      if (form && submitAttempts.has(form)) this.markInteracted();
    });
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  get willValidate(): boolean {
    return this.internals.willValidate;
  }

  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  reportValidity(): boolean {
    const valid = this.internals.reportValidity();
    if (!valid) this.markInteracted();
    return valid;
  }

  /** Like a native control's: a non-empty message is a custom error until it is set to ''. */
  setCustomValidity(message: string): void {
    this.customMessage = String(message);
    this.validate();
    this.syncUserInvalid();
  }

  formResetCallback(): void {
    this.interacted = false;
    this.resetToDefault();
    this.commit();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state !== 'string') return;
    this.restoreState(state);
    this.commit();
  }

  protected abstract formValue(): string | null;
  /** What the browser saves to restore the control after navigation; null saves nothing. */
  protected formState(): string | null {
    return this.formValue() ?? '';
  }
  protected abstract validate(): void;
  protected abstract resetToDefault(): void;
  protected abstract restoreState(state: string): void;

  /** Pushes the current value and validity to the form. Call after every value change. */
  protected commit(): void {
    this.internals.setFormValue(this.formValue(), this.formState());
    this.validate();
    this.syncUserInvalid();
  }

  /** The user committed an edit, so validation errors may now be shown. */
  protected markInteracted(): void {
    this.interacted = true;
    this.syncUserInvalid();
  }

  /** validate() reports through here, so a custom error joins the component's own flags. */
  protected setValidity(flags: ValidityStateFlags, message?: string, anchor?: HTMLElement): void {
    const custom = this.customMessage;
    this.internals.setValidity(
      custom ? { ...flags, customError: true } : flags,
      custom || message,
      anchor,
    );
  }

  /** Marks the element users focus as invalid (or not) for assistive technology. */
  protected exposeInvalid(on: boolean): void {
    this.internals.ariaInvalid = on ? 'true' : 'false';
  }

  /** A control barred from validation (disabled) never shows an error, like :user-invalid. */
  private syncUserInvalid(): void {
    const internals = this.internals;
    const on = this.interacted && internals.willValidate && !internals.validity.valid;
    this.toggleState('user-invalid', on);
    this.exposeInvalid(on);
  }
}
