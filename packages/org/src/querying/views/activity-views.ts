// OpenActivity and ActivityHistory: the activities of a record as the org lists them, built from Task and Event rows (cases soql/091, 094, 095).

import {
  boolean,
  findField,
  NotImplementedError,
  nowMs,
  temporalOf,
  type Query,
  type SObjectDescribe,
  MS_PER_DAY,
} from "@napex/apex-model";
import type { Asking } from "../querier.ts";
import type { StoredRecord } from "../../records/index.ts";

const VIEWS = new Set(["openactivity", "activityhistory"]);
const LIST_LIMIT = 500;

export function isActivityView(name: string): boolean {
  return VIEWS.has(name.toLowerCase());
}

export function activityViewRows(
  at: Asking,
  view: SObjectDescribe,
  linkField: string,
  parentId: string,
  q: Query,
): StoredRecord[] {
  const open = view.name.toLowerCase() === "openactivity";
  if (
    q.select.some(
      (s) =>
        s.kind === "field" &&
        s.path.length === 1 &&
        s.path[0]!.toLowerCase() === "activitytype",
    )
  ) {
    throw new NotImplementedError(
      `${view.name}.ActivityType, whose value the org derives from the activity's type`,
      at.loc,
    );
  }
  const rows: StoredRecord[] = [];
  const now = nowMs();
  for (const kind of ["Task", "Event"]) {
    const activity = at.sobject(kind);
    for (const r of activity ? at.run.store.records.rowsOf(activity) : []) {
      if (r.fields.get(linkField.toLowerCase())?.value?.v !== parentId) continue;
      if (isOpen(at, r, now) === open)
        rows.push(asView(view, r, kind === "Task", !open));
    }
  }
  if (rows.length > LIST_LIMIT)
    throw new NotImplementedError(
      `a ${view.name} list over ${LIST_LIMIT} rows, whose cut the org does not show`,
      at.loc,
    );
  return open ? inOpenOrder(rows, Math.floor(now / MS_PER_DAY)) : inHistoryOrder(rows);
}

const isTaskRow = (r: StoredRecord): boolean => r.fields.get("istask")?.value?.v === true;

const timeOf = (r: StoredRecord, field: string): number | undefined => temporalOf(r.fields.get(field)?.value ?? null)?.key;

function inOpenOrder(rows: StoredRecord[], today: number): StoredRecord[] {
  const dayOf = (r: StoredRecord) => {
    const start = timeOf(r, "startdatetime");
    return timeOf(r, "activitydate") ?? (start === undefined ? today : Math.floor(start / MS_PER_DAY));
  };
  const undated = (r: StoredRecord) => Number(isTaskRow(r) && timeOf(r, "activitydate") === undefined);
  return [...rows].sort((a, b) => dayOf(a) - dayOf(b) || Number(isTaskRow(b)) - Number(isTaskRow(a)) || undated(a) - undated(b) || (timeOf(a, "startdatetime") ?? 0) - (timeOf(b, "startdatetime") ?? 0));
}

function inHistoryOrder(rows: StoredRecord[]): StoredRecord[] {
  const startOf = (r: StoredRecord) => (isTaskRow(r) ? Infinity : (timeOf(r, "startdatetime") ?? 0));
  return [...rows].sort((a, b) => (startOf(a) === startOf(b) ? 0 : startOf(a) - startOf(b)));
}

function isOpen(at: Asking, r: StoredRecord, now: number): boolean {
  if (r.describe.name === "Task")
    return r.fields.get("isclosed")?.value?.v !== true;
  if (r.fields.get("isalldayevent")?.value?.v === true)
    throw new NotImplementedError(
      "an all-day Event in OpenActivities or ActivityHistories",
      at.loc,
    );
  const end = temporalOf(r.fields.get("enddatetime")?.value ?? null);
  if (!end)
    throw new NotImplementedError(
      "an Event without an end in OpenActivities or ActivityHistories",
      at.loc,
    );
  const start = temporalOf(r.fields.get("startdatetime")?.value ?? null);
  const today = new Date(now).setUTCHours(0, 0, 0, 0);
  if (start && ((start.key <= now && end.key > now) || (end.key <= now && end.key >= today)))
    throw new NotImplementedError(
      "an Event under way or ended today in OpenActivities or ActivityHistories, where the org's open/closed cut is not recorded",
      at.loc,
    );
  return end.key > now;
}

function asView(
  view: SObjectDescribe,
  r: StoredRecord,
  isTask: boolean,
  closed: boolean,
): StoredRecord {
  const fields: StoredRecord["fields"] = new Map();
  for (const [key, slot] of r.fields) {
    const f = findField(view, key);
    if (f) fields.set(key, { name: f.name, value: slot.value });
  }
  const start = r.fields.get("startdatetime");
  if (start) fields.set("startdatetime", start);
  fields.set("istask", { name: "IsTask", value: boolean(isTask) });
  fields.set("isclosed", { name: "IsClosed", value: boolean(closed) });
  return { id: r.id, describe: view, fields, deleted: false };
}
