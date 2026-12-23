// SelectOption, the item of a Visualforce picklist: value, label, disabled, escape (case types/060).

import { ApexException, boolean, definePlugin, string, type ApexObject, type Value } from '@napex/plugin-api';

type Option = { value: string; label: string; disabled: boolean; escape: boolean };

const optionOf = (v: Value): Option => (v as { t: 'Ref'; v: ApexObject }).v.native as Option;

/** A null value or label is a NullPointerException naming its position (types/060). */
function text(v: Value | undefined, position: number): string {
  if (v?.t !== 'String') throw new ApexException('System.NullPointerException', `Argument ${position} cannot be null`);
  return v.v;
}

/** The value of a SelectOption, undefined for any other value: a list of them sorts by it (case types/061). */
export function selectOptionValue(v: Value): string | undefined {
  const native = v?.t === 'Ref' && v.v.type.name === 'SelectOption' ? (v.v.native as Option | undefined) : undefined;
  return native?.value;
}

export const selectOptionPlugin = definePlugin({
  name: 'stdlib/select-option',
  register(r) {
    r.defineClass('SelectOption', {
      namespace: 'System',
      constructors: [
        { params: ['Object', 'String'], impl: (_, self, [value, label]) => void (self.native = { value: text(value, 1), label: text(label, 2), disabled: false, escape: true } satisfies Option) },
        {
          params: ['Object', 'String', 'Boolean'],
          impl: (_, self, [value, label, disabled]) => void (self.native = { value: text(value, 1), label: text(label, 2), disabled: disabled?.t === 'Boolean' && disabled.v, escape: true } satisfies Option),
        },
      ],
      instance: {
        getValue: { params: [], returns: 'String', impl: (_, self) => string(optionOf(self).value) },
        getLabel: { params: [], returns: 'String', impl: (_, self) => string(optionOf(self).label) },
        getDisabled: { params: [], returns: 'Boolean', impl: (_, self) => boolean(optionOf(self).disabled) },
        getEscapeItem: { params: [], returns: 'Boolean', impl: (_, self) => boolean(optionOf(self).escape) },
        setValue: { params: ['String'], returns: 'void', impl: (_, self, [v]) => void (optionOf(self).value = text(v, 1)) },
        setLabel: { params: ['String'], returns: 'void', impl: (_, self, [v]) => void (optionOf(self).label = text(v, 1)) },
        setDisabled: { params: ['Boolean'], returns: 'void', impl: (_, self, [v]) => void (optionOf(self).disabled = v?.t === 'Boolean' && v.v) },
        setEscapeItem: { params: ['Boolean'], returns: 'void', impl: (_, self, [v]) => void (optionOf(self).escape = v?.t === 'Boolean' && v.v) },
        toString: {
          params: [],
          returns: 'String',
          impl: (_: unknown, self: Value) => {
            const o = optionOf(self);
            return string(`System.SelectOption[value="${o.value}", label="${o.label}", disabled="${o.disabled}"]`);
          },
        },
      },
    });
  },
});
