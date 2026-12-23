// A for-each over map.keySet() or map.values() while the map itself is changed: which changes the loop survives.
Map<String, Integer> m = new Map<String, Integer>{ 'a' => 1, 'b' => 2, 'c' => 3 };
try {
    Integer seen = 0;
    for (String k : m.keySet()) { seen++; m.remove(k); }
    System.debug('keySet remove from the map: seen ' + seen + ' left ' + m.size());
} catch (Exception e) { System.debug('keySet remove from the map: ' + e.getTypeName() + ': ' + e.getMessage()); }
m = new Map<String, Integer>{ 'a' => 1, 'b' => 2, 'c' => 3 };
try {
    Integer seen = 0;
    for (String k : m.keySet()) { seen++; m.put(k + 'x', 9); }
    System.debug('keySet put into the map: seen ' + seen + ' size ' + m.size());
} catch (Exception e) { System.debug('keySet put into the map: ' + e.getTypeName() + ': ' + e.getMessage()); }
m = new Map<String, Integer>{ 'a' => 1, 'b' => 2, 'c' => 3 };
try {
    Integer seen = 0;
    for (Integer v : m.values()) { seen++; m.remove('a'); m.put('z' + seen, v); }
    System.debug('values change the map: seen ' + seen + ' size ' + m.size());
} catch (Exception e) { System.debug('values change the map: ' + e.getTypeName() + ': ' + e.getMessage()); }
m = new Map<String, Integer>{ 'a' => 1, 'b' => 2, 'c' => 3 };
Set<String> keys = m.keySet();
try {
    for (String k : keys) { keys.remove(k); }
    System.debug('remove from the keySet itself');
} catch (Exception e) { System.debug('remove from the keySet itself: ' + e.getTypeName() + ': ' + e.getMessage()); }
