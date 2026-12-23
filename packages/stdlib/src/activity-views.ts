// OpenActivity and ActivityHistory: the activities of a record as the org lists them, built from Task and Event rows (cases soql/091, 094, 095).

import {
  ApexException,
  boolean,
  findField,
  NotImplementedError,
  nowMs,
  temporalOf,
  type NativeContext,
  type Query,
  type SObjectDescribe,
} from "@napex/plugin-api";
import { isEventObject } from "./event-bus.ts";
import { orgStore, type StoredRecord } from "./org-store.ts";

const VIEWS = new Set(["openactivity", "activityhistory"]);
/** The org lists at most this many rows in one of these child lists; a parent with more is not recorded. */
const LIST_LIMIT = 500;

/** OpenActivity and ActivityHistory are read only through a child list: a query that names one is refused (cases soql/094, 095). */
export function isActivityView(name: string): boolean {
  return VIEWS.has(name.toLowerCase());
}

/** An entity a query may not name in FROM: an activity view, or a platform event, which is published to the event bus and never stored (cases soql/094, 095, events/010). */
export const refusesQuery = (d: SObjectDescribe): boolean => isActivityView(d.name) || isEventObject(d);

/** The error the org gives a query that names an entity that does not support query in FROM. */
export function activityViewRefusal(name: string): ApexException {
  return new ApexException(
    "System.QueryException",
    `entity type ${name} does not support query`,
  );
}

/**
 * The rows of a parent's OpenActivities or ActivityHistories child list: its Tasks and Events that match the
 * list, as rows of the view's describe. Nothing is stored: the list is computed when the query runs.
 */
export function activityViewRows(
  ctx: NativeContext,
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
      ctx.loc,
    );
  }
  // Without ORDER BY the org's row order (ActivityDate etc.) is not recorded: rows come in insertion order, and only
  // order-independent reads (sizes, sets) are covered by soql/091.
  const rows: StoredRecord[] = [];
  const now = nowMs();
  for (const kind of ["Task", "Event"]) {
    const activity = ctx.sobject(kind);
    for (const r of activity ? orgStore(ctx).records.rowsOf(activity) : []) {
      if (r.fields.get(linkField.toLowerCase())?.value?.v !== parentId) continue;
      if (isOpen(ctx, r, now) === open)
        rows.push(asView(view, r, kind === "Task", !open));
    }
  }
  if (rows.length > LIST_LIMIT)
    throw new NotImplementedError(
      `a ${view.name} list over ${LIST_LIMIT} rows, whose cut the org does not show`,
      ctx.loc,
    );
  return rows;
}

/** A Task is open until its status closes it; an Event is open until it ends. */
function isOpen(ctx: NativeContext, r: StoredRecord, now: number): boolean {
  if (r.describe.name === "Task")
    return r.fields.get("isclosed")?.value?.v !== true;
  if (r.fields.get("isalldayevent")?.value?.v === true)
    throw new NotImplementedError(
      "an all-day Event in OpenActivities or ActivityHistories",
      ctx.loc,
    );
  const end = temporalOf(r.fields.get("enddatetime")?.value ?? null);
  if (!end)
    throw new NotImplementedError(
      "an Event without an end in OpenActivities or ActivityHistories",
      ctx.loc,
    );
  // soql/091 only has Events wholly in the future or wholly in the past, so it cannot tell the org's rule apart
  // from "EndDateTime in the future". Salesforce documents ActivityDateTime >= now (open) and ActivityDate < today
  // (history); the two differ for an Event under way or one that ended today, so those are not implemented.
  const start = temporalOf(r.fields.get("startdatetime")?.value ?? null);
  const today = new Date(now).setUTCHours(0, 0, 0, 0);
  if (start && ((start.key <= now && end.key > now) || (end.key <= now && end.key >= today)))
    throw new NotImplementedError(
      "an Event under way or ended today in OpenActivities or ActivityHistories, where the org's open/closed cut is not recorded",
      ctx.loc,
    );
  return end.key > now;
}

/** The activity's values under the view's describe: the fields both share, plus IsTask and IsClosed. */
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
  fields.set("istask", { name: "IsTask", value: boolean(isTask) });
  fields.set("isclosed", { name: "IsClosed", value: boolean(closed) });
  return { id: r.id, describe: view, fields, deleted: false };
}
