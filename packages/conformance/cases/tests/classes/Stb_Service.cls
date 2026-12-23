public virtual class Stb_Service {
  public virtual String greet(String name, Integer times) { return 'real'; }
  public virtual Integer count() { return 1; }
  public virtual void ping() { }
  public virtual List<String> names(Set<Id> ids, Map<String, Integer> m) { return null; }
  public virtual Account acct(Account a) { return a; }
  public virtual String over(String a) { return 'a'; }
  public virtual String over(Integer a) { return 'b'; }
  public virtual Decimal dec() { return 1.5; }
  public virtual Boolean flag() { return true; }
  public virtual Object anything(Object o) { return o; }
  public static String stat() { return 'static'; }
  public String nonVirtual() { return 'nv'; }
  public virtual Stb_Service self() { return this; }
}
