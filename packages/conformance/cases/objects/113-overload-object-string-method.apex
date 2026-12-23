public class Ov { public String f(Object o) { return 'Object'; } public String f(String x) { return 'String'; } public String make() { return 'x'; } }
Ov helper = new Ov();
System.debug(new Ov().f(helper.make()));
