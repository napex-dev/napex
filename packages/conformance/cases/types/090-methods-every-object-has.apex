// Methods that compile though not every class's page lists them, and addError on a String field.
String s = 'abc';
List<String> l = new List<String>{ 'a' };
Set<Integer> st = new Set<Integer>{ 1 };
Map<String, Integer> m = new Map<String, Integer>{ 'a' => 1 };
System.debug(s.toString());
System.debug(s.equals(s));
System.debug(s.hashCode() == s.hashCode());
System.debug(l.toString());
System.debug(l.equals(l.clone()));
System.debug(l.hashCode() == l.clone().hashCode());
System.debug(l.iterator().next());
System.debug(st.toString());
System.debug(st.clone());
System.debug(st.hashCode() == st.clone().hashCode());
System.debug(st.iterator().next());
System.debug(m.toString());
System.debug(m.clone());
System.debug(m.hashCode() == m.clone().hashCode());
if (s == null) {
    Account a = new Account();
    a.Name.addError('x');
    System.debug(a.Name.toString());
}
System.debug('compiled');
