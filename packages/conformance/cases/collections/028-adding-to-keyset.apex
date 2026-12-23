Map<String, Integer> m = new Map<String, Integer>{'a' => 1};
Set<String> keys = m.keySet();
keys.add('b');
System.debug(keys);
System.debug(m);
