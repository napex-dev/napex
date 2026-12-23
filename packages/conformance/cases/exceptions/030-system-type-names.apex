try {
    Map<String, Integer> m = null;
    m.put('a', 1);
} catch (Exception e) {
    System.debug(e.getTypeName());
}
try {
    Integer[] xs = new Integer[2];
    xs[2] = 1;
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
