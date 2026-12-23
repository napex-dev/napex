Object o = 5;
try {
    Long l = (Long) o;
    System.debug(l);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Decimal d = (Decimal) o;
    System.debug(d);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Double x = (Double) o;
    System.debug(x);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object big = 5L;
try {
    Integer i = (Integer) big;
    System.debug(i);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object dbl = 2.5d;
try {
    Decimal d = (Decimal) dbl;
    System.debug(d);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
