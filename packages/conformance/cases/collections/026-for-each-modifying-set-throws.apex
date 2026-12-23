Set<Integer> s = new Set<Integer>{1, 2, 3};
for (Integer x : s) {
    System.debug(x);
    if (x == 2) s.add(4);
}
System.debug('after');
