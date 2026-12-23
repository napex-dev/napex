// System.Quiddity, the enum of the contexts a transaction runs in: the org's values in its order (case core/043).

import { definePlugin } from '@napex/plugin-api';

/** The org's order, ordinal 0 first. */
const QUIDDITIES = [
  'BATCH_ACS',
  'BATCH_CHUNK_SERIAL',
  'BATCH_CHUNK_PARALLEL',
  'FUTURE',
  'SCHEDULED',
  'SYNCHRONOUS',
  'RUN_INTEGRATION_TESTS',
  'RUNTEST_SYNC',
  'RUNTEST_ASYNC',
  'RUNTEST_DEPLOY',
  'VF',
  'QUEUEABLE',
  'REMOTE_ACTION',
  'AURA',
  'QUICK_ACTION',
  'BULK_API',
  'SOAP',
  'REST',
  'INVOCABLE_ACTION',
  'ANONYMOUS',
  'INBOUND_EMAIL_SERVICE',
  'BATCH_APEX',
  'DISCOVERABLE_LOGIN',
  'IOT',
  'COMMERCE_INTEGRATION',
  'TRANSACTION_FINALIZER_QUEUEABLE',
  'FUNCTION_CALLBACK',
  'POST_INSTALL_SCRIPT',
  'PLATFORM_EVENT_PUBLISH_CALLBACK',
  'EXTERNAL_SERVICE_CALLBACK',
  'TRANSACTION_SECURITY_POLICY',
  'UNDEFINED',
];

export const quiddityPlugin = definePlugin({
  name: 'stdlib/quiddity',
  register(r) {
    r.defineClass('Quiddity', { namespace: 'System', enumValues: QUIDDITIES });
  },
});
