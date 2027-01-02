// The child rows of a record that a for loop over a query has not read yet.
import type { ApexObject } from './values.ts';

export interface LaterChildren {
  batches(): () => readonly ApexObject[];
}
