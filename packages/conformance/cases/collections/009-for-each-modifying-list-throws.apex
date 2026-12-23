List<Integer> xs = new List<Integer>{1, 2, 3};
for (Integer x : xs) {
    System.debug(x);
    if (x == 2) xs.add(4);
}
System.debug('after');
