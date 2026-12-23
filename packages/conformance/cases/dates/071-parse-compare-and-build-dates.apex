// A Date compared with a Datetime, and Date, Datetime and Time values built out of range (parsing is per locale: tests/Tst_UserLocaleDates).
System.debug(Date.newInstance(2020, 0, 3));
System.debug(Date.newInstance(2020, 13, 3));
System.debug(Date.newInstance(2020, 2, 31));
System.debug(Date.newInstance(2020, 3, 0));
System.debug(Date.newInstance(2020, -1, -1));
System.debug(Datetime.newInstance(1984, 1, 1, 0, 90, 0).format('yyyy-MM-dd HH:mm'));
System.debug(Datetime.newInstance(1984, 1, 1, 25, 0, 61).format('yyyy-MM-dd HH:mm:ss'));
System.debug(Datetime.newInstance(1984, 13, 0, 0, -1, 0).format('yyyy-MM-dd HH:mm'));
System.debug(Datetime.newInstanceGmt(1984, 1, 32, 0, 1410, 0));
System.debug(Time.newInstance(25, 61, 0, 0));
Date day = Date.newInstance(2026, 3, 10);
Datetime before = Datetime.newInstanceGmt(2026, 3, 9, 23, 0, 0);
Datetime noon = Datetime.newInstanceGmt(2026, 3, 10, 12, 0, 0);
Datetime midnight = Datetime.newInstanceGmt(day, Time.newInstance(0, 0, 0, 0));
for (Datetime x : new List<Datetime>{ before, noon, midnight }) {
    System.debug((x > day) + ' ' + (x < day) + ' ' + (x >= day) + ' ' + (x <= day) + ' ' + (day > x) + ' ' + (day < x) + ' ' + (x == day) + ' ' + (x != day));
}
