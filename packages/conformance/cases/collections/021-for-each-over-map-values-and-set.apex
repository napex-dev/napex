Map<String, Integer> m = new Map<String, Integer>{'a' => 1, 'b' => 2};
Integer sum = 0;
for (Integer v : m.values()) sum += v;
System.debug(sum);
Set<String> keys = m.keySet();
for (String k : keys) System.debug(k);
keys.remove('a');
System.debug(m);
