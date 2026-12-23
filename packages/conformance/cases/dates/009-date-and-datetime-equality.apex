// A Date compared with the Datetime at its midnight: as Objects, in assertions, and after a Date is stored in a Datetime field.
Date d = Date.newInstance(2026, 12, 21);
Datetime dt = d;
Object od = d;
Object odt = dt;
System.debug('objects ' + (od == odt) + ' ' + (odt == od));
System.debug('typed ' + (d == dt) + ' ' + (dt == d));
try {
  System.Assert.areEqual(d, dt);
  System.debug('areEqual date, datetime passes');
} catch (Exception e) {
  System.debug('areEqual date, datetime -> ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
  System.Assert.areEqual(dt, d);
  System.debug('areEqual datetime, date passes');
} catch (Exception e) {
  System.debug('areEqual datetime, date -> ' + e.getTypeName() + ': ' + e.getMessage());
}
System.debug('equals ' + d.equals(dt) + ' ' + dt.equals(d));
Event ev = new Event();
try {
  ev.StartDateTime = d;
  System.debug('assigned ' + ev.StartDateTime);
  Object stored = ev.StartDateTime;
  System.debug('stored is Datetime ' + (stored instanceof Datetime) + ' is Date ' + (stored instanceof Date));
  System.debug('stored == d ' + (stored == (Object) d));
  try {
    System.Assert.areEqual(d, ev.StartDateTime);
    System.debug('areEqual date, stored passes');
  } catch (Exception e) {
    System.debug('areEqual date, stored -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
} catch (Exception e) {
  System.debug('assign -> ' + e.getTypeName() + ': ' + e.getMessage());
}
Event viaPut = new Event();
viaPut.put('StartDateTime', d);
System.debug('put ' + viaPut.StartDateTime);
