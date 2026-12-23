public class Ov { public String f(Object o) { return 'Object'; } public String f(String x) { return 'String'; } public String make() { return 'x'; } }
String s = null;
System.debug(new Ov().f(s));
