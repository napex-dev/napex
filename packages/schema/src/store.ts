// A schema held in memory and read lazily: the standard schema Napex ships, or the org data a conformance case adds to it.
import type { SchemaIndex, SObjectSchema } from './format.ts';
import { unprefixed, type CustomMetadataRecord, type StandardLabels } from '@napex/apex-model';
import { TypeNames } from './types.ts';
import { checkSettings, settingsFrom, type OrgSettings } from './settings.ts';

export interface StoreContents {
  object(name: string): SObjectSchema | undefined;
  unlisted?(name: string): SObjectSchema | undefined;
  labels?(language: string): StandardLabels | undefined;
  customMetadata?(type: string): CustomMetadataRecord[] | undefined;
  records?(sobject: string): CustomMetadataRecord[] | undefined;
}

export class SchemaStore {
  readonly index: SchemaIndex;
  private readonly names = new Map<string, string>();
  private readonly cmdt = new Map<string, string>();
  private readonly objects = new Map<string, SObjectSchema>();
  private typeNames: TypeNames | undefined;

  private readonly contents: StoreContents;

  constructor(index: SchemaIndex, contents: StoreContents) {
    this.index = index;
    this.contents = contents;
    for (const o of this.index.objects) this.names.set(o.name.toLowerCase(), o.name);
    for (const t of this.index.customMetadata) this.cmdt.set(t.toLowerCase(), t);
    for (const [map, all] of [[this.names, this.index.objects.map((o) => o.name)], [this.cmdt, this.index.customMetadata]] as const) {
      for (const name of all) {
        const bare = unprefixed(name);
        if (bare && !map.has(bare)) map.set(bare, name);
      }
    }
    const settings = this.orgSettings();
    if (settings.personAccounts !== undefined || settings.multiCurrency !== undefined) checkSettings(settings, this.sobject('Account'));
  }

  orgSettings(): OrgSettings {
    return settingsFrom(this.index.settings);
  }

  sobjectNames(): string[] {
    return this.index.objects.map((o) => o.name);
  }

  objectName(name: string): string | undefined {
    return this.names.get(name.toLowerCase());
  }

  sobject(name: string, opts?: { unlisted?: true }): SObjectSchema | undefined {
    const exact = this.objectName(name);
    if (!exact) return opts?.unlisted ? this.contents.unlisted?.(name) : undefined;
    let o = this.objects.get(exact);
    if (!o) {
      o = this.contents.object(exact);
      if (!o) throw new Error(`the schema lists ${exact} but has no describe of it`);
      this.objects.set(exact, o);
    }
    return o;
  }

  sobjectByKeyPrefix(prefix: string): SObjectSchema | undefined {
    const o = this.index.objects.find((x) => x.keyPrefix === prefix);
    return o ? this.sobject(o.name) : undefined;
  }

  orgDomain(): string | undefined {
    return this.index.orgDomain;
  }

  standardLabels(language: string): StandardLabels | undefined {
    return this.contents.labels?.(language);
  }

  customMetadata(type: string): CustomMetadataRecord[] {
    const exact = this.cmdt.get(type.toLowerCase());
    return (exact && this.contents.customMetadata?.(exact)) || [];
  }

  setupRecords(runningUser?: string): { sobject: string; rows: CustomMetadataRecord[] }[] {
    const sets = (this.index.records ?? []).map((sobject) => ({ sobject, rows: this.contents.records?.(sobject) ?? [] }));
    const named = this.index.runningUser;
    if (!named || !runningUser) return sets;
    return sets.map((set) => ({
      sobject: set.sobject,
      rows: set.rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === named ? runningUser : v]))),
    }));
  }

  mayBeType(name: string): boolean {
    this.typeNames ??= new TypeNames(this.names.values(), undefined, false);
    return this.typeNames.mayExist(name);
  }
}
