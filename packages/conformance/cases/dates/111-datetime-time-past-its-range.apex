// Datetime.newInstance and newInstanceGmt with an hour, minute or second past its range, or below zero.
System.debug(Datetime.newInstanceGmt(1984, 1, 1, 0, 1410, 0));
System.debug(Datetime.newInstanceGmt(1984, 1, 1, 25, 0, 0));
System.debug(Datetime.newInstanceGmt(1984, 1, 1, 0, 0, 3600));
System.debug(Datetime.newInstanceGmt(1984, 1, 1, -1, 0, 0));
System.debug(Datetime.newInstanceGmt(1984, 1, 1, 0, -90, 0));
System.debug(Datetime.newInstanceGmt(1984, 12, 31, 23, 59, 61));
System.debug(Datetime.newInstance(1984, 1, 1, 0, 1410, 0).hour() + ':' + Datetime.newInstance(1984, 1, 1, 0, 1410, 0).minute());
System.debug(Datetime.newInstance(1984, 1, 1, 24, 0, 0).day());
