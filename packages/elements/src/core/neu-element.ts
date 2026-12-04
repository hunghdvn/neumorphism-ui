import type { ComponentDef } from './define.js';
import {
  attributeName,
  coerceProperty,
  parseAttribute,
  parseProps,
  reflects,
  serializeAttribute,
  type PropDecl,
  type PropValue,
} from './props.js';

/**
 * HTMLElement does not exist in Node (SSR, React server rendering). Falling back to an empty
 * class lets every module be imported there; nothing is ever constructed on the server.
 */
const ServerSafeHTMLElement: typeof HTMLElement =
  (globalThis.HTMLElement as typeof HTMLElement | undefined) ??
  (class {} as unknown as typeof HTMLElement);

const sheets = new WeakMap<ComponentDef, CSSStyleSheet>();
/** Getters that define() installed, as opposed to accessors an author wrote. */
const installedGetters = new WeakSet<() => unknown>();

function sheetFor(def: ComponentDef): CSSStyleSheet {
  let sheet = sheets.get(def);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(def.styles);
    sheets.set(def, sheet);
  }
  return sheet;
}

/** Whether a declarative root lacks one of the data-ref nodes the template renders. */
const missingRef = (root: ShadowRoot, refs: readonly string[]) =>
  refs.some((name) => !root.querySelector(`[data-ref="${name}"]`));

export abstract class NeuElement extends ServerSafeHTMLElement {
  declare static def: ComponentDef;
  /** Own properties to re-apply after upgrade besides def.props (spec §6.2 step 3). */
  static extraProperties: readonly string[] = [];

  static get observedAttributes(): string[] {
    return Object.entries(this.def.props).map(([key, decl]) => attributeName(key, decl));
  }

  /** Installs accessors for def.props and registers the tag. Safe to call in Node. */
  static define(): void {
    const def = this.def;
    for (const [key, decl] of Object.entries(def.props)) {
      if (this.definesAccessor(key)) continue;
      const get = function (this: NeuElement) {
        return this.props[key];
      };
      installedGetters.add(get);
      Object.defineProperty(this.prototype, key, {
        configurable: true,
        enumerable: true,
        get,
        set(this: NeuElement, value: unknown) {
          this.setProp(key, coerceProperty(decl, value));
        },
      });
    }
    const registry = globalThis.customElements as CustomElementRegistry | undefined;
    if (registry && !registry.get(def.tag)) {
      registry.define(def.tag, this as unknown as CustomElementConstructor);
    }
  }

  /**
   * True when this class defines `key`, or a class between it and NeuElement wrote its own
   * accessor for it. Accessors that define() installed on a parent do not count: they coerce with
   * the parent's declarations, and this class may declare the prop differently.
   */
  private static definesAccessor(key: string): boolean {
    if (Object.prototype.hasOwnProperty.call(this.prototype, key)) return true;
    let proto = Object.getPrototypeOf(this.prototype) as object | null;
    for (; proto !== null && proto !== NeuElement.prototype; proto = Object.getPrototypeOf(proto)) {
      const descriptor = Object.getOwnPropertyDescriptor(proto, key);
      if (descriptor) return !(descriptor.get && installedGetters.has(descriptor.get));
    }
    return false;
  }

  protected readonly internals: ElementInternals;
  protected readonly props: Record<string, PropValue>;
  private root: ShadowRoot | null = null;
  private readonly refs = new Map<string, Element>();
  private reflecting = false;
  private hasConnected = false;
  private formDisabled = false;
  /** The author's tabindex (null when none is set), kept current by syncFocusable. */
  private authorTabIndex: string | null = null;
  /** The tabindex syncFocusable last left on the host (null: removed; undefined: never ran). */
  private writtenTabIndex: string | null | undefined;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.props = parseProps(this.def.props, (name) => this.getAttribute(name));
    // Disabled controls emit no events at all, including the native click (spec §6.4).
    this.addEventListener(
      'click',
      (event) => {
        if (!this.isDisabled) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true },
    );
  }

  connectedCallback(): void {
    if (!this.hasConnected) {
      this.hasConnected = true;
      this.upgradeProperties();
      this.update(this.allKeys());
      this.ensureRoot();
    }
    this.connected();
  }

  disconnectedCallback(): void {
    this.disconnected();
  }

  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (this.reflecting) return;
    for (const [key, decl] of Object.entries(this.def.props)) {
      if (attributeName(key, decl) === name) {
        this.setProp(key, parseAttribute(decl, value), true);
        return;
      }
    }
  }

  /** Called by the browser for form-associated subclasses inside a disabled fieldset. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.propChanged('disabled');
  }

  protected get def(): ComponentDef {
    return (this.constructor as typeof NeuElement).def;
  }

  protected get isDisabled(): boolean {
    return this.props.disabled === true || this.formDisabled;
  }

  /** Element marked data-ref="name" in the shadow root, or null before the root exists. */
  protected ref<T extends Element = HTMLElement>(name: string): T | null {
    if (!this.root) return null;
    let el = this.refs.get(name);
    if (!el) {
      const found = this.root.querySelector(`[data-ref="${name}"]`);
      if (!found) return null;
      this.refs.set(name, found);
      el = found;
    }
    return el as T;
  }

  protected setProp(key: string, value: PropValue, fromAttribute = false): void {
    const decl = this.def.props[key];
    if (!decl || Object.is(this.props[key], value)) return;
    this.props[key] = value;
    if (!fromAttribute && reflects(key, decl, this.def)) this.reflect(key, decl, value);
    this.propChanged(key);
  }

  protected toggleState(name: string, on: boolean): void {
    if (on) this.internals.states.add(name);
    else this.internals.states.delete(name);
  }

  /**
   * Focusable: the author's tabindex, or 0. Not focusable: no tabindex at all.
   * A tabindex other than the one this method last left there was set (or removed) by the author
   * since, as a roving-tabindex widget or a framework re-render does; it becomes the author's value.
   */
  protected syncFocusable(focusable: boolean): void {
    const current = this.getAttribute('tabindex');
    if (current !== this.writtenTabIndex) this.authorTabIndex = current;
    const wanted = focusable ? (this.authorTabIndex ?? '0') : null;
    if (wanted === null) this.removeAttribute('tabindex');
    else if (current !== wanted) this.setAttribute('tabindex', wanted);
    this.writtenTabIndex = wanted;
  }

  /** For controls whose host is the control: aria-disabled and focusability follow isDisabled. */
  protected syncDisabledState(): void {
    this.internals.ariaDisabled = this.isDisabled ? 'true' : null;
    this.syncFocusable(!this.isDisabled);
  }

  /**
   * Runs on every prop change, connected or not. ElementInternals work (form value, validity) is
   * fine here; leave shadow-DOM and attribute writes to update().
   */
  protected willUpdate(_changed: ReadonlySet<string>): void {}
  /** Patches host state and shadow DOM for the changed props. Must be idempotent. */
  protected update(_changed: ReadonlySet<string>): void {}
  /** Runs once, after the shadow root exists (rendered or adopted from SSR). */
  protected rendered(): void {}
  protected connected(): void {}
  protected disconnected(): void {}

  private allKeys(): Set<string> {
    return new Set(Object.keys(this.def.props));
  }

  /** willUpdate, then update once connected, with the same one-key set. */
  private propChanged(key: string): void {
    const changed = new Set([key]);
    this.willUpdate(changed);
    if (this.hasConnected) this.update(changed);
  }

  private reflect(key: string, decl: PropDecl, value: PropValue): void {
    const attribute = serializeAttribute(decl, value);
    const name = attributeName(key, decl);
    this.reflecting = true;
    try {
      if (attribute === null) this.removeAttribute(name);
      else this.setAttribute(name, attribute);
    } finally {
      this.reflecting = false;
    }
  }

  private upgradeProperties(): void {
    const ctor = this.constructor as typeof NeuElement;
    const self = this as unknown as Record<string, unknown>;
    for (const key of [...Object.keys(ctor.def.props), ...ctor.extraProperties]) {
      if (!Object.prototype.hasOwnProperty.call(this, key)) continue;
      const value = self[key];
      delete self[key];
      self[key] = value;
    }
  }

  /** `loaded`: DOMContentLoaded fired, so the parser is done and nothing is left to wait for. */
  private ensureRoot(loaded?: Event): void {
    if (this.root) return;
    let root = this.internals.shadowRoot;
    // The data-ref names the template renders. A root that lacks one is unfinished, or was rendered
    // by another version of this component (a page cached before an upgrade).
    const refs = root
      ? [...this.def.template(this.props).value.matchAll(/data-ref="([^"]+)"/g)].map((m) => m[1]!)
      : [];
    if (!loaded && document.readyState === 'loading' && this.parsing(root, refs)) {
      this.waitForParser(root, refs);
      return;
    }
    // No root yet, or one still unfinished after the parser is done (a truncated response):
    // render the template, so rendered() and every update() find their nodes.
    if (!root || missingRef(root, refs)) {
      root ??= this.attachShadow({
        mode: 'open',
        delegatesFocus: this.def.delegatesFocus ?? false,
      });
      root.innerHTML = this.def.template(this.props).value;
    }
    this.adoptRoot(root);
  }

  /**
   * While the document loads, the parser may still be writing this element's declarative shadow
   * root (spec §8.1). That is only possible while nothing has been parsed inside the element but
   * whitespace, and nothing after it or after an ancestor (across shadow roots, through their
   * hosts): the template comes first and is never inserted itself, so any other node follows
   * `</template>`. Until then a root that has every data-ref node may still be short of text, and
   * the parser would append the rest after update() wrote it. One created by script in the middle
   * of the page renders at once. A root still missing a `refs` node is unfinished as well
   * (streaming, truncated, or rendered by another version), whatever follows the element.
   */
  private parsing(root: ShadowRoot | null, refs: readonly string[]): boolean {
    if (root && missingRef(root, refs)) return true;
    const content = (node: Node) => node.nodeType !== 3 || node.textContent!.trim();
    if (this.nextSibling !== null || [...this.childNodes].some(content)) return false;
    // Only a real ShadowRoot leads on to its host: on the Document, `host` is a named property
    // (a form or image named "host").
    for (
      let node = this.parentNode;
      node;
      node = node instanceof ShadowRoot ? node.host : node.parentNode
    ) {
      if (node.nextSibling !== null) return false;
    }
    return true;
  }

  /**
   * Watches the tree that holds the element, and every shadow root above it up to the document,
   * until a child or a following node shows the parser has moved past the element; and an
   * unfinished root until its data-ref nodes are complete. Then ensureRoot() decides again.
   * DOMContentLoaded is the fallback, after which a root that is still unfinished is rendered
   * afresh.
   */
  private waitForParser(root: ShadowRoot | null, refs: readonly string[]): void {
    const resume = (loaded?: Event) => {
      observer.disconnect();
      document.removeEventListener('DOMContentLoaded', resume);
      this.ensureRoot(loaded);
    };
    const observer = new MutationObserver(() => {
      if (!this.parsing(root, refs)) resume();
    });
    const options = { childList: true, subtree: true };
    let tree = this.getRootNode();
    observer.observe(tree, options);
    while (tree instanceof ShadowRoot) {
      tree = tree.host.getRootNode();
      observer.observe(tree, options);
    }
    if (root) observer.observe(root, options);
    document.addEventListener('DOMContentLoaded', resume);
  }

  private adoptRoot(root: ShadowRoot): void {
    this.root = root;
    root.adoptedStyleSheets = [sheetFor(this.def)];
    root.querySelector('style[data-neu-ssr]')?.remove();
    this.rendered();
    this.update(this.allKeys());
  }
}
