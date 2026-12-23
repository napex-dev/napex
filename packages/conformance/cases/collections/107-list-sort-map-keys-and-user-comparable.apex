// Sorting the keys of a Map<Date,String>, a Comparable class wrapping a Date, and a Comparable whose compareTo throws.
public class Day implements Comparable {
  public Date d;
  public Day(Date d) { this.d = d; }
  public Integer compareTo(Object o) {
    Date other = ((Day) o).d;
    if (d == other) return 0;
    return other > d ? -1 : 1;
  }
}
public class Bad implements Comparable {
  public Integer compareTo(Object o) { throw new IllegalArgumentException('no order'); }
}
List<String> out = new List<String>();
List<Day> days = new List<Day>{ new Day(Date.newInstance(2026, 3, 1)), new Day(Date.newInstance(2025, 3, 1)), new Day(Date.newInstance(2026, 1, 1)) };
try { days.sort(); out.add('comparable days ' + days[0].d + ' ' + days[1].d + ' ' + days[2].d); } catch (Exception e) { out.add('comparable days ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Bad> bad = new List<Bad>{ new Bad(), new Bad() };
try { bad.sort(); out.add('throwing compareTo ok'); } catch (Exception e) { out.add('throwing compareTo ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Bad> badOne = new List<Bad>{ new Bad() };
try { badOne.sort(); out.add('one throwing compareTo ok'); } catch (Exception e) { out.add('one throwing compareTo ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Date, String> byDate = new Map<Date, String>{ Date.newInstance(2026, 2, 1) => 'b', Date.newInstance(2026, 1, 1) => 'a', Date.newInstance(2026, 3, 1) => 'c' };
List<Date> keys = new List<Date>(byDate.keySet());
keys.sort();
out.add('keys sorted ' + keys);
List<String> values = new List<String>();
for (Date k : keys) values.add(byDate.get(k));
out.add('values by sorted keys ' + values);
List<Date> descending = new List<Date>();
List<Date> ascending = new List<Date>(byDate.keySet());
ascending.sort();
for (Integer i = ascending.size() - 1; i >= 0; i--) descending.add(ascending[i]);
out.add('descending ' + descending);
List<Date> sortedCopy = new List<Date>(ascending);
sortedCopy.sort();
out.add('sort twice ' + (sortedCopy == ascending));
for (String s : out) System.debug(s);
