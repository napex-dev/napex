public class Ov {
  public String f(Object o) { return 'Object'; }
  public String f(String s) { return 'String'; }
  public String g(Integer i) { return 'Integer'; }
  public String g(Long l) { return 'Long'; }
  public String g(Decimal d) { return 'Decimal'; }
  public String g(Double d) { return 'Double'; }
  public String h(List<Object> l) { return 'List<Object>'; }
  public String h(List<String> l) { return 'List<String>'; }
  public String k(SObject s) { return 'SObject'; }
  public String k(Account a) { return 'Account'; }
  public String m(Id i) { return 'Id'; }
  public String m(String s) { return 'String'; }
  public String n(Object a, String b) { return 'Object,String'; }
  public String n(String a, Object b) { return 'String,Object'; }
  public String p(Iterable<String> i) { return 'Iterable'; }
  public String p(List<String> l) { return 'List'; }
  public String q(Set<Object> s) { return 'Set<Object>'; }
  public String q(Object o) { return 'Object'; }
  public String r(Boolean b) { return 'Boolean'; }
  public String r(Object o) { return 'Object'; }
}
List<String> out = new List<String>();
out.add('f(String) ' + new Ov().f('x'));
out.add('f(Integer) ' + new Ov().f(1));
String s = null; Object o = 'x';
out.add('f(String null) ' + new Ov().f(s));
out.add('f(Object) ' + new Ov().f(o));
out.add('g(1) ' + new Ov().g(1));
out.add('g(1L) ' + new Ov().g(1L));
out.add('g(1.5) ' + new Ov().g(1.5));
out.add('g(1.5d) ' + new Ov().g(1.5d));
Integer i = 1; out.add('g(Integer var) ' + new Ov().g(i));
out.add('h(List<String>) ' + new Ov().h(new List<String>()));
out.add('h(List<Object>) ' + new Ov().h(new List<Object>()));
out.add('h(List<Integer>) ' + new Ov().h(new List<Integer>()));
out.add('k(Account) ' + new Ov().k(new Account()));
out.add('k(Contact) ' + new Ov().k(new Contact()));
SObject so = new Account(); out.add('k(SObject var) ' + new Ov().k(so));
out.add('m(Id) ' + new Ov().m(UserInfo.getUserId()));
out.add('m(String) ' + new Ov().m('x'));
out.add('p(List) ' + new Ov().p(new List<String>()));
out.add('p(Set) ' + new Ov().p(new Set<String>()));
out.add('q(Set<String>) ' + new Ov().q(new Set<String>()));
out.add('q(Set<Object>) ' + new Ov().q(new Set<Object>()));
out.add('r(true) ' + new Ov().r(true));
for (String l : out) System.debug(l);
