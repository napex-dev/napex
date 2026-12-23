try {
  Integer.valueOf('abc');
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Decimal.valueOf('x1');
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Integer.valueOf((String) null);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Integer i = Math.mod(1, 0);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
