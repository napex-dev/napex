// Datetime.format letter 'u': day number of the week, Monday = 1 ... Sunday = 7.
Datetime mon = Datetime.newInstanceGmt(2024, 4, 1, 12, 0, 0);
Datetime wed = Datetime.newInstanceGmt(2024, 4, 3, 12, 0, 0);
Datetime sat = Datetime.newInstanceGmt(2024, 4, 6, 12, 0, 0);
Datetime sun = Datetime.newInstanceGmt(2024, 4, 7, 12, 0, 0);
System.debug(mon.formatGmt('u'));
System.debug(wed.formatGmt('u'));
System.debug(sat.formatGmt('u'));
System.debug(sun.formatGmt('u'));
System.debug(sun.formatGmt('uu'));
System.debug(mon.formatGmt('uuu'));
System.debug(sun.formatGmt('u-u'));
System.debug(sun.format('u', 'America/New_York'));
System.debug(Datetime.newInstanceGmt(2024, 4, 8, 3, 0, 0).format('u', 'America/New_York'));
