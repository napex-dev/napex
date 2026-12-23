// The Component tab: the record and an editor for each @api property, all kept in the page's URL.
import { Field, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useCommitted } from '@/lib/committed';
import type { Changes, Info, Scenario } from '@/lib/types';
import { NamedLabel, PropertyField } from '@/record/property-field';
import { RecordPicker } from '@/record/record-picker';

interface Props {
  info: Info;
  shown: Scenario;
  search: string;
  set(changes: Changes): void;
  /** Goes up when the records may have changed. */
  records: number;
}

export function ComponentTab({ info, shown, search, set, records }: Props) {
  const query = new URLSearchParams(search);
  const record = query.get('recordId') ?? shown.recordId ?? '';
  const named = query.get('objectApiName') ?? shown.objectApiName ?? '';
  const object = useCommitted(named, (text) => set({ objectApiName: text.trim() }));
  const recordId = useCommitted(record, (text) => set({ recordId: text.trim() }));
  const sobject = named || info.objects[0] || '';
  return (
    <div className="flex flex-col gap-8 p-4 pt-1">
      <FieldSet className="gap-4">
        <FieldLegend variant="label" className="text-muted-foreground">Record</FieldLegend>
        <FieldGroup className="gap-4">
          <Field>
            <NamedLabel htmlFor="object" name="objectApiName">
              Object
            </NamedLabel>
            <Input id="object" list="objects" autoComplete="off" placeholder={info.objects[0] ?? 'Account'} {...object} />
            <datalist id="objects">
              {info.suggestions.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </Field>
          <Field>
            <NamedLabel htmlFor="record-id" name="recordId">
              Record Id
            </NamedLabel>
            <Input id="record-id" autoComplete="off" placeholder="001…" className="font-mono" {...recordId} />
          </Field>
          <RecordPicker sobject={sobject} recordId={record} records={records} pick={(id) => set({ recordId: id, objectApiName: sobject })} />
        </FieldGroup>
      </FieldSet>
      <FieldSet className="gap-4">
        <FieldLegend variant="label" className="text-muted-foreground">Properties</FieldLegend>
        {info.props.length ? (
          <FieldGroup className="gap-4">
            {info.props.map((prop) => (
              <PropertyField key={prop.name} prop={prop} current={query.get(`p.${prop.name}`)} held={shown.props[prop.name]} set={(text) => set({ [`p.${prop.name}`]: text })} />
            ))}
          </FieldGroup>
        ) : (
          <p className="text-muted-foreground">No @api properties besides the record.</p>
        )}
      </FieldSet>
    </div>
  );
}
