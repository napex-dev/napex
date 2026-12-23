public class Thing {}
Object o = 'text';
try {
    Integer i = (Integer) o;
} catch (TypeException e) {
    System.debug(e.getMessage());
    System.debug(e.getLineNumber());
}
Object n = 5;
try {
    String s = (String) n;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Object t = new Thing();
try {
    String s = (String) t;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Thing x = (Thing) n;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
