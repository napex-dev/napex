Object o = new List<String>{'a', 'b'};
List<String> xs = (List<String>) o;
System.debug(xs);
try {
    List<Integer> ys = (List<Integer>) o;
    System.debug(ys);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    List<Object> zs = (List<Object>) o;
    System.debug(zs);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object m = new Map<String, Integer>{'a' => 1};
Map<String, Integer> mm = (Map<String, Integer>) m;
System.debug(mm);
try {
    Map<String, String> ms = (Map<String, String>) m;
    System.debug(ms);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object s = new Set<String>{'x'};
try {
    List<String> sl = (List<String>) s;
    System.debug(sl);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
