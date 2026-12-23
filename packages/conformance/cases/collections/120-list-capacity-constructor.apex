// new List<T>(Integer): is it a capacity (empty list) or a size?
List<String> a = new List<String>(3);
System.debug(a.size());
a.add('x');
System.debug(a);
List<Integer> b = new List<Integer>(0);
System.debug(b.size());
try {
    List<String> c = new List<String>(-1);
    System.debug(c.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Integer n = null;
    List<String> d = new List<String>(n);
    System.debug(d.size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
List<Account> accounts = new List<Account>(2);
System.debug(accounts.size());
