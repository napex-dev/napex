Integer zero = 0;
try {
    Integer x = 1 / zero;
} catch (MathException e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Integer y = 1 / zero;
} catch (Exception e) {
    System.debug('as Exception: ' + e.getTypeName());
}
