// The roll-ups the platform keeps that no schema declares, saved through the parent save as declared ones are (docs/explanation/design/saves.md).

export interface PlatformRollup {
  parent: string;
  field: string;
  child: string;
  lookup: string;
  summarized: string;
  op: 'sum';
  probeCase: string;
}

export const PLATFORM_ROLLUPS: readonly PlatformRollup[] = [
  { parent: 'Opportunity', field: 'Amount', child: 'OpportunityLineItem', lookup: 'OpportunityId', summarized: 'TotalPrice', op: 'sum', probeCase: 'products/001-plan-probe-opportunity-line-item.apex' },
];
