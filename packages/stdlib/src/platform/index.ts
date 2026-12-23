// The platform layer: what Salesforce's own application layer does on a save, as save plans per object family (docs/explanation/design/saves.md). This index lists the families, one per line.

import type { PlatformFamily } from '../order-of-execution/save-plan.ts';
import { accounts } from './accounts.ts';
import { activities } from './activities.ts';
import { campaigns } from './campaigns.ts';
import { cases } from './cases.ts';
import { contact } from './contact.ts';
import { contentVersion } from './content-version.ts';
import { duplicateRecords } from './duplicate-records.ts';
import { email } from './email.ts';
import { hierarchySettings } from './hierarchy-settings.ts';
import { opportunities } from './opportunities.ts';
import { opportunityContact } from './opportunity-contact.ts';
import { products } from './products.ts';
import { setupRows } from './setup-rows.ts';
import { share } from './share.ts';
import { standardShare } from './standard-share.ts';
import { workflowTasks } from './workflow-tasks.ts';

/** Every object family the platform layer knows, one per line. An object in none of them runs the standard plan. */
export const PLATFORM: readonly PlatformFamily[] = [
  accounts,
  activities,
  campaigns,
  cases,
  contact,
  contentVersion,
  duplicateRecords,
  email,
  hierarchySettings,
  opportunities,
  opportunityContact,
  products,
  setupRows,
  share,
  standardShare,
  workflowTasks,
];
