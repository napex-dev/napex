// Auth.UserData, the value a registration handler or auth provider gets (cases auth/001-005).
import { defineNativeClasses } from '@napex/apex-model';

const STRING_FIELDS = ['identifier', 'firstName', 'lastName', 'fullName', 'email', 'link', 'username', 'locale', 'provider', 'siteLoginUrl'];

export const authClasses = defineNativeClasses({
  name: 'apex-classes/auth',
  register(r) {
    r.defineClass('UserData', {
      namespace: 'Auth',
      exactConstructors: true,
      fields: { ...Object.fromEntries(STRING_FIELDS.map((f) => [f, 'String'])), attributeMap: 'Map<String,String>', idToken: 'String' },
      constructors: [
        {
          params: [...STRING_FIELDS.map(() => 'String'), 'Map<String,String>'],
          impl: (_ctx, self, args) => {
            [...STRING_FIELDS, 'attributeMap'].forEach((f, i) => self.fields.set(f, args[i] ?? null));
            self.fields.set('idToken', null);
          },
        },
      ],
    });
  },
});
