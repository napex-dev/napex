Long a = System.currentTimeMillis();
Long b = System.currentTimeMillis();
System.debug(b >= a);
System.debug(a > 1700000000000L);
System.debug(a < 4102444800000L);
Long viaDatetime = Datetime.now().getTime();
System.debug(Math.abs(viaDatetime - a) < 5000L);
Long c = System.currentTimeMillis() - a;
System.debug(c >= 0 && c < 5000L);
