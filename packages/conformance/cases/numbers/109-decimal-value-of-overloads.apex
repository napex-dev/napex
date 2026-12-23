// Decimal.valueOf takes a Double, a Long or a String.
Double x = 1.5;
Long l = 7L;
Integer i = 3;
System.debug(Decimal.valueOf(x));
System.debug(Decimal.valueOf(l));
System.debug(Decimal.valueOf(i));
System.debug(Decimal.valueOf('4.50'));
