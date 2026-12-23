List<Integer> xs = new List<Integer>{1, 2, 3};
try {
    for (Integer x : xs) {
        if (x == 2) xs.add(4);
    }
    System.debug('done');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
} finally {
    System.debug('finally');
}
System.debug('after');
