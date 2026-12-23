Map<String, Integer> m = new Map<String, Integer>{'a' => 1};
List<Integer> vs = m.values();
vs.add(9);
m.put('b', 2);
System.debug(vs);
System.debug(m);
