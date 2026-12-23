// A schema held in memory and read lazily: the standard schema Napex ships (docs/explanation/design/project.md), or the org data a conformance case adds to it.
// There is no on-disk format of its own: whoever builds a store says how its objects and records are read.

import type { MirrorIndex, SObjectSchema } from './format.ts';
import { unprefixed, type CustomMetadataRecord } from '@napex/plugin-api';
import { TypeNames } from './types.ts';
import { checkSettings, settingsFrom, type OrgSettings } from './settings.ts';

/** Where a store reads what its index lists; each is asked for by the exact name the index has, and only when first used. */
export interface StoreContents {
  object(name: string): SObjectSchema | undefined;
  customMetadata?(type: string): CustomMetadataRecord[] | undefined;
  records?(sobject: string): CustomMetadataRecord[] | undefined;
}

/** A schema: the index says what it holds; objects and records are read on first use; names are case-insensitive. */
export class MirrorStore {
  readonly index: MirrorIndex;
  private readonly names = new Map<string, string>();
  private readonly cmdt = new Map<string, string>();
  private readonly objects = new Map<string, SObjectSchema>();
  private typeNames: TypeNames | undefined;

  private readonly contents: StoreContents;

  constructor(index: MirrorIndex, contents: StoreContents) {
    this.index = index;
    this.contents = contents;
    for (const o of this.index.objects) this.names.set(o.name.toLowerCase(), o.name);
    for (const t of this.index.customMetadata) this.cmdt.set(t.toLowerCase(), t);
    // A package's code names its own objects without the namespace (`QueueableJobSetting__mdt` for `btcdev__QueueableJobSetting__mdt`).
    for (const [map, all] of [[this.names, this.index.objects.map((o) => o.name)], [this.cmdt, this.index.customMetadata]] as const) {
      for (const name of all) {
        const bare = unprefixed(name);
        if (bare && !map.has(bare)) map.set(bare, name);
      }
    }
    // Settings the describe contradicts: the schema is not one org's.
    const settings = this.orgSettings();
    if (settings.personAccounts !== undefined || settings.multiCurrency !== undefined) checkSettings(settings, this.object('Account'));
  }

  /** The org settings (docs/explanation/design/saves.md). */
  orgSettings(): OrgSettings {
    return settingsFrom(this.index.settings);
  }

  /** The exact names of the objects the store lists, each once (no unprefixed aliases). */
  sobjectNames(): string[] {
    return this.index.objects.map((o) => o.name);
  }

  /** The object's exact name, or undefined if the store does not hold it. */
  objectName(name: string): string | undefined {
    return this.names.get(name.toLowerCase());
  }

  object(name: string): SObjectSchema | undefined {
    const exact = this.objectName(name);
    if (!exact) return undefined;
    let o = this.objects.get(exact);
    if (!o) {
      o = this.contents.object(exact);
      if (!o) throw new Error(`the schema lists ${exact} but has no describe of it`);
      this.objects.set(exact, o);
    }
    return o;
  }

  /** The SObject whose record Ids start with the prefix (`001` → Account), or undefined. */
  sobjectByKeyPrefix(prefix: string): SObjectSchema | undefined {
    const o = this.index.objects.find((x) => x.keyPrefix === prefix);
    return o ? this.object(o.name) : undefined;
  }

  /** The object's schema for the runtime and checker (docs/explanation/design/language.md); the same as object(). */
  sobject(name: string): SObjectSchema | undefined {
    return this.object(name);
  }

  /** The org's My Domain host, or undefined if the store has none. */
  orgDomain(): string | undefined {
    return this.index.orgDomain;
  }

  customMetadata(type: string): CustomMetadataRecord[] {
    const exact = this.cmdt.get(type.toLowerCase());
    return (exact && this.contents.customMetadata?.(exact)) || [];
  }

  /** The setup objects whose records the store holds, with them: what a test sees without SeeAllData (docs/explanation/design/project.md). The org's rows that name the user the schema was read as name `runningUser` here. */
  setupRecords(runningUser?: string): { sobject: string; rows: CustomMetadataRecord[] }[] {
    const sets = (this.index.records ?? []).map((sobject) => ({ sobject, rows: this.contents.records?.(sobject) ?? [] }));
    const named = this.index.runningUser;
    if (!named || !runningUser) return sets;
    return sets.map((set) => ({
      sobject: set.sobject,
      rows: set.rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === named ? runningUser : v]))),
    }));
  }

  /** Whether a written type name may name an SObject of the store (it lists no Apex types, so a name that is none may still be a type). */
  mayBeType(name: string): boolean {
    this.typeNames ??= new TypeNames(this.names.values(), undefined, false);
    return this.typeNames.mayExist(name);
  }
}
