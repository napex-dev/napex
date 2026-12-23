class P {
    Integer v;
    P(Integer v) {
        this.v = v;
    }
}
System.debug(new Set<Integer>{10, 9, 100, -1});
System.debug(new Map<Integer, String>{10 => 'a', 9 => 'b'});
System.debug(new Set<String>{'b', null, 'B', 'a'});
System.debug(new Set<Decimal>{2.5, 10.0, 1.00});
System.debug(new Set<Decimal>{1.0, 1.00}.size());
System.debug(new Set<P>{new P(2), new P(1)});
List<Integer> order = new List<Integer>();
for (Integer i : new Set<Integer>{10, 9, 100}) order.add(i);
System.debug(order);
System.debug(new Set<Boolean>{true, false});
System.debug(new List<Integer>{3, 1, 2});
