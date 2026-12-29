// What the parts of a value take on the heap of an org, in bytes (docs/agents/adr/0252-approximated-heap.md).

export const HEAP_BYTES = { object: 4, reference: 4, boxedDecimal: 40, nativeCall: 12, fieldInRecord: 20 } as const;
