public class Ov { public String f(Object o) { return 'Object'; } public String f(SObject x) { return 'SObject'; } public Account make() { return new Account(); } }
Ov helper = new Ov();
System.debug(new Ov().f(helper.make()));
