import { describe, expect, test } from 'vitest';
import './all.js';
import { componentDocs } from './docs.js';
import { definitions, formDefaultProp } from './ssr.js';

describe('component docs', () => {
  test('every definition has docs', () => {
    expect([...componentDocs.keys()].sort()).toEqual([...definitions.keys()].sort());
  });

  test('descriptions cover exactly the props and JS-only properties', () => {
    for (const [tag, def] of definitions) {
      const docs = componentDocs.get(tag)!;
      const defaultProp = formDefaultProp(def);
      const expected = [
        ...Object.keys(def.props),
        ...Object.keys(def.properties ?? {}),
        ...(defaultProp ? [defaultProp] : []),
      ].sort();
      expect(Object.keys(docs.descriptions).sort(), tag).toEqual(expected);
      for (const [key, text] of Object.entries(docs.descriptions)) {
        expect(text.trim(), `${tag} ${key}`).not.toBe('');
        expect(text, `${tag} ${key}`).not.toBe('TODO');
      }
    }
  });

  test('keyboard is documented where spec §7 lists keys', () => {
    const withKeys = [
      'neu-button',
      'neu-icon-button',
      'neu-number-field',
      'neu-checkbox',
      'neu-radio-group',
      'neu-switch',
      'neu-slider',
      'neu-select',
    ];
    for (const [tag, docs] of componentDocs) {
      expect(docs.keyboard.length > 0, tag).toBe(withKeys.includes(tag));
    }
  });

  /** The property descriptor of `name` on the prototype chain of `proto`, without reading it. */
  function descriptorOf(proto: object, name: string): PropertyDescriptor | undefined {
    for (
      let p: object | null = proto;
      p && p !== HTMLElement.prototype;
      p = Object.getPrototypeOf(p)
    ) {
      const found = Object.getOwnPropertyDescriptor(p, name);
      if (found) return found;
    }
    return undefined;
  }

  test('documented members and methods exist on the element class', () => {
    for (const [tag, docs] of componentDocs) {
      const proto = customElements.get(tag)!.prototype as object;
      for (const member of docs.members ?? []) {
        const found = descriptorOf(proto, member.name);
        expect(found?.get, `${tag} ${member.name} getter`).toBeTypeOf('function');
        expect(found?.set === undefined, `${tag} ${member.name} readonly`).toBe(
          member.readonly === true,
        );
        expect(member.description.trim(), `${tag} ${member.name}`).not.toBe('');
      }
      for (const method of docs.methods ?? []) {
        expect(descriptorOf(proto, method.name)?.value, `${tag} ${method.name}()`).toBeTypeOf(
          'function',
        );
        expect(method.description.trim(), `${tag} ${method.name}()`).not.toBe('');
      }
    }
  });

  test('no name is both a described prop and a member or method', () => {
    for (const [tag, docs] of componentDocs) {
      const described = Object.keys(docs.descriptions);
      for (const { name } of [...(docs.members ?? []), ...(docs.methods ?? [])]) {
        expect(described, `${tag} ${name}`).not.toContain(name);
      }
    }
  });

  test('every form control documents the form API', () => {
    for (const [tag, def] of definitions) {
      if (!def.form) continue;
      const docs = componentDocs.get(tag)!;
      const methods = (docs.methods ?? []).map((method) => method.name);
      expect(methods, tag).toEqual(
        expect.arrayContaining(['checkValidity', 'reportValidity', 'setCustomValidity']),
      );
      expect(
        (docs.members ?? []).map((member) => member.name),
        tag,
      ).toEqual(expect.arrayContaining(['form', 'validity', 'validationMessage', 'willValidate']));
    }
  });

  test('class-only properties of single components are documented', () => {
    const member = (tag: string, name: string) =>
      componentDocs.get(tag)!.members?.find((entry) => entry.name === name);
    expect(member('neu-number-field', 'valueAsNumber')).toMatchObject({ type: 'number' });
    expect(member('neu-number-field', 'valueAsNumber')?.readonly).toBeUndefined();
    expect(member('neu-radio', 'checked')).toMatchObject({ type: 'boolean', readonly: true });
    expect(member('neu-option', 'label')).toMatchObject({ type: 'string', readonly: true });
    for (const tag of ['neu-button', 'neu-icon-button']) {
      expect(member(tag, 'form'), tag).toMatchObject({
        type: 'HTMLFormElement | null',
        readonly: true,
      });
    }
    for (const tag of ['neu-text-field', 'neu-textarea', 'neu-number-field']) {
      const methods = componentDocs.get(tag)!.methods!.map((method) => method.name);
      expect(methods, tag).toEqual(
        expect.arrayContaining(['focus', 'select', 'setSelectionRange']),
      );
    }
  });
});
