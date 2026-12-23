// The ordered days a loop runs over: dates collected into a set under conditions, then sorted and looped.
List<String> out = new List<String>();
Date effective = Date.newInstance(2026, 6, 1);
List<Date> starts = new List<Date>{ Date.newInstance(2026, 7, 1), Date.newInstance(2026, 1, 1), null, Date.newInstance(2026, 6, 1) };
List<Date> ends = new List<Date>{ null, Date.newInstance(2026, 8, 31), Date.newInstance(2026, 5, 31), null };
Set<Date> days = new Set<Date>();
days.add(effective);
for (Integer i = 0; i < starts.size(); i++) {
  Date s = starts[i];
  Date en = ends[i] == null ? null : ends[i].addDays(1);
  if (s != null && s >= effective) days.add(s);
  if (en != null && en >= effective) days.add(en);
}
List<Date> ordered = new List<Date>(days);
ordered.sort();
out.add('size ' + ordered.size());
for (Date d : ordered) out.add('day ' + d);
List<Date> noneDated = new List<Date>(new Set<Date>());
noneDated.sort();
List<Date> fallback = noneDated.isEmpty() ? new List<Date>{ null } : noneDated;
out.add('fallback ' + fallback.size() + ' ' + fallback[0]);
for (String s : out) System.debug(s);
