List<Integer> xs = new List<Integer>{1, 2, 3, 4, 5};
Integer sum = 0;
for (Integer x : xs) {
    if (x == 2) continue;
    if (x == 5) break;
    sum += x;
}
System.debug(sum);
for (String s : new String[]{'p', 'q'}) {
    for (Integer n : new List<Integer>{1, 2}) {
        System.debug(s + n);
    }
}
for (Integer x : new List<Integer>()) {
    System.debug('never');
}
List<Integer> copy = new List<Integer>();
for (Integer x : xs) copy.add(x * 10);
System.debug(copy);
