// Messaging.InboundEmail, InboundEnvelope, InboundEmailResult, their Header and attachment classes and the InboundEmailHandler interface: plain data (case messaging/126).

import { boolean, definePlugin } from '@napex/plugin-api';

const noArguments = [{ params: [], impl: () => undefined }];

export const inboundEmailPlugin = definePlugin({
  name: 'stdlib/inbound-email',
  register(r) {
    // An unset field reads null.
    r.defineClass('InboundEmail', {
      namespace: 'Messaging',
      constructors: noArguments,
      fields: {
        authenticationResults: 'Map<String,String>',
        binaryAttachments: 'List<Messaging.InboundEmail.BinaryAttachment>',
        ccAddresses: 'List<String>',
        fromAddress: 'String',
        fromName: 'String',
        headers: 'List<Messaging.InboundEmail.Header>',
        htmlBody: 'String',
        htmlBodyIsTruncated: 'Boolean',
        inReplyTo: 'String',
        messageId: 'String',
        plainTextBody: 'String',
        plainTextBodyIsTruncated: 'Boolean',
        references: 'List<String>',
        replyTo: 'String',
        subject: 'String',
        textAttachments: 'List<Messaging.InboundEmail.TextAttachment>',
        toAddresses: 'List<String>',
      },
    });
    r.defineClass('InboundEmail.Header', { namespace: 'Messaging', constructors: noArguments, fields: { name: 'String', value: 'String' } });
    r.defineClass('InboundEmail.TextAttachment', {
      namespace: 'Messaging',
      constructors: noArguments,
      fields: { body: 'String', bodyIsTruncated: 'Boolean', charset: 'String', fileName: 'String', headers: 'List<Messaging.InboundEmail.Header>', mimeTypeSubType: 'String' },
    });
    r.defineClass('InboundEmail.BinaryAttachment', {
      namespace: 'Messaging',
      constructors: noArguments,
      fields: { body: 'Blob', fileName: 'String', headers: 'List<Messaging.InboundEmail.Header>', mimeTypeSubType: 'String' },
    });
    r.defineClass('InboundEnvelope', { namespace: 'Messaging', constructors: noArguments, fields: { fromAddress: 'String', toAddress: 'String' } });
    // The result starts as a success.
    r.defineClass('InboundEmailResult', {
      namespace: 'Messaging',
      constructors: [{ params: [], impl: (_ctx, self) => void self.fields.set('success', boolean(true)) }],
      fields: { message: 'String', success: 'Boolean' },
    });
    r.defineClass('InboundEmailHandler', { namespace: 'Messaging' });
  },
});
