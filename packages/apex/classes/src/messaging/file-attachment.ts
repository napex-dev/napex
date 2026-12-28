// Messaging.EmailFileAttachment: a file a single email carries (cases messaging/008-012, compile/268).

import { ApexException, NotImplementedError, blobOf, boolean, defineNativeClasses, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import type { EmailFile } from '@napex/org/saving';

const PROPERTIES = { body: 'Blob', filename: 'String', contenttype: 'String', inline: 'Boolean', id: 'Id' };

const objectOf = (self: Value): ApexObject => {
  if (self?.t !== 'Ref') throw new Error('expected an EmailFileAttachment');
  return self.v;
};

function kept(field: string, value: Value): Value {
  if (field === 'inline' && value === null) throw new ApexException('System.NullPointerException', 'Cannot set property inline to NULL');
  return value;
}

export function emailFiles(ctx: NativeContext, list: Value): (EmailFile | null)[] | null {
  if (list === null) return null;
  return ctx.items(list)!.map((file) => {
    if (file === null) return null;
    const { fields } = objectOf(file);
    const name = fields.get('filename');
    const type = fields.get('contenttype');
    return { name: name?.t === 'String' ? name.v : null, contentType: type?.t === 'String' ? type.v : null, size: blobOf(fields.get('body'))?.length ?? null };
  });
}

export const fileAttachmentClasses = defineNativeClasses({
  name: 'apex-classes/file-attachment',
  register(r) {
    const setter = (field: keyof typeof PROPERTIES) => ({
      params: [PROPERTIES[field]],
      returns: 'void',
      impl: (_ctx: NativeContext, self: Value, [v]: Value[]) => void objectOf(self).fields.set(field, kept(field, v ?? null)),
    });
    const getter = (field: keyof typeof PROPERTIES) => ({
      params: [],
      returns: PROPERTIES[field],
      impl: (_ctx: NativeContext, self: Value) => objectOf(self).fields.get(field) ?? null,
    });

    r.defineClass('EmailFileAttachment', {
      namespace: 'Messaging',
      constructors: [{ params: [], impl: (_ctx, self) => void self.fields.set('inline', boolean(false)) }],
      fields: PROPERTIES,
      readOnlyFields: ['id'],
      written: (_ctx, _self, field, value) => kept(field, value),
      notSerializable: 'unrecorded',
      copy: (ctx) => {
        throw new NotImplementedError('clone of an EmailFileAttachment', ctx.loc);
      },
      instance: {
        setBody: setter('body'),
        getBody: getter('body'),
        setFileName: setter('filename'),
        getFileName: getter('filename'),
        setContentType: setter('contenttype'),
        getContentType: getter('contenttype'),
        setInline: setter('inline'),
        getInline: getter('inline'),
        getId: getter('id'),
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (_ctx: NativeContext, self: Value, [other]: Value[]) => boolean(other?.t === 'Ref' && other.v === objectOf(self)),
        },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const { fields } = objectOf(self);
            if (fields.get('body')) throw new NotImplementedError('String.valueOf of an EmailFileAttachment with a body', ctx.loc);
            const shown = (field: string) => {
              const v = fields.get(field);
              return v?.t === 'String' || v?.t === 'Boolean' ? String(v.v) : 'null';
            };
            return string(`Messaging.EmailFileAttachment[getBody=null;getContentType=${shown('contenttype')};getFileName=${shown('filename')};getId=null;getInline=${shown('inline')};]`);
          },
        },
      },
    });
  },
});
