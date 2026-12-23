class Bag {
    List<String> items = new List<String>();
    Map<String, Integer> counts;
    void put(String s) {
        items.add(s);
        if (counts == null) counts = new Map<String, Integer>();
        Integer n = counts.get(s);
        counts.put(s, n == null ? 1 : n + 1);
    }
}
Integer total(List<Integer> xs) {
    Integer t = 0;
    for (Integer x : xs) t += x;
    return t;
}
Bag b = new Bag();
b.put('a');
b.put('b');
b.put('a');
System.debug(b);
System.debug(b.items.size());
System.debug(b.counts.get('a'));
System.debug(total(new List<Integer>{1, 2, 3}));
