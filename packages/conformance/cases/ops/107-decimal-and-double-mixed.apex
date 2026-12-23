// Decimal and Double together: comparison, equality through Object, arithmetic and assertEquals.
Decimal d = 123.45;
Double x = 123.45;
Decimal e = 0.1;
Double y = 0.1;
System.debug(d == x);
System.debug(x == d);
System.debug(e == y);
System.debug(d < x);
System.debug(d <= x);
System.debug(e > y);
Object od = d;
Object ox = x;
System.debug(od == ox);
System.debug(ox == od);
System.debug(od.equals(ox));
System.debug(ox.equals(od));
Decimal whole = 123;
Double wholeX = 123.0;
Object ow = whole;
Object owx = wholeX;
System.debug(ow == owx);
System.debug(ow.equals(owx));
System.debug(d + x);
System.debug(d - x);
System.debug(d * x);
System.debug(d / x);
System.debug(e + y);
Object sum = d + x;
System.debug(sum instanceof Double);
System.debug(sum instanceof Decimal);
try {
    System.assertEquals(od, ox);
    System.debug('assertEquals decimal double passed');
} catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
    System.assertEquals(123, wholeX);
    System.debug('assertEquals integer double passed');
} catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
    System.assertEquals(123, whole);
    System.debug('assertEquals integer decimal passed');
} catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
try {
    System.assertEquals(123.45, x);
    System.debug('assertEquals literal double passed');
} catch (Exception ex) {
    System.debug(ex.getTypeName() + ': ' + ex.getMessage());
}
