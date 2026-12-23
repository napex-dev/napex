Object o = JSON.deserializeUntyped('{"b": 1, "a": [1, 2.5, "x", null, true, {"n": {}}], "big": 3000000000, "dec": 1.50, "exp": 1e2, "neg": -7, "s": "a\\u00e9\\n"}');
Map<String, Object> m = (Map<String, Object>) o;
System.debug(m);
for (String k : m.keySet()) {
  Object v = m.get(k);
  String t = v instanceof Integer ? 'Integer' : v instanceof Long ? 'Long' : v instanceof Decimal ? 'Decimal' : v instanceof Double ? 'Double' : v instanceof String ? 'String' : v instanceof List<Object> ? 'List' : v instanceof Map<String, Object> ? 'Map' : 'other';
  System.debug(k + ' ' + t);
}
List<Object> a = (List<Object>) m.get('a');
System.debug((a[1] instanceof Decimal) + ' ' + (a[5] instanceof Map<String, Object>));
System.debug(JSON.deserializeUntyped('"x"'));
System.debug(JSON.deserializeUntyped('12'));
System.debug(JSON.deserializeUntyped('null'));
System.debug(JSON.deserializeUntyped('[]'));
System.debug(JSON.deserializeUntyped(JSON.serialize(m)) == m);
