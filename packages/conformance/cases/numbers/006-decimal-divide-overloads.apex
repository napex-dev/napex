Decimal ten = 10;
System.debug(ten.divide(4, 2));
System.debug(ten.divide(3, 2));
System.debug(ten.divide(3, 0));
System.debug(ten.divide(Decimal.valueOf('0.3'), 3));
System.debug(Decimal.valueOf(-10).divide(3, 2));
System.debug(Decimal.valueOf(25).divide(10, 0));
System.debug(Decimal.valueOf(35).divide(10, 0));
try { System.debug(ten.divide(0, 2)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Decimal n = null; System.debug(ten.divide(n, 2)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
