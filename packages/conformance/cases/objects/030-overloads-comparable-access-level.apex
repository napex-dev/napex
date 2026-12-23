public class Over {
  public String f(List<Map<String, Object>> x) { return 'maps'; }
  public String f(List<SObject> x) { return 'sobjects'; }
  public String g(SObject s) { return 'sobject'; }
  public String g(Map<String, Object> m) { return 'map'; }
}
public class Rank implements Comparable {
  public Integer n;
  public Rank(Integer n) { this.n = n; }
  public Integer compareTo(Object other) {
    return n - ((Rank) other).n;
  }
}
Over o = new Over();
System.debug(o.f(new List<Account>()));
System.debug(o.f(new List<Map<String, Object>>()));
SObject s = null;
System.debug(o.g(s));
Map<String, Object> m = null;
System.debug(o.g(m));
System.debug(new List<Account>().getSObjectType());
System.debug(new List<SObject>().getSObjectType());
System.debug(AccessLevel.USER_MODE);
System.debug(AccessLevel.SYSTEM_MODE == AccessLevel.USER_MODE);
List<Rank> ranks = new List<Rank>{ new Rank(3), new Rank(1), new Rank(2) };
ranks.sort();
System.debug(ranks[0].n + ' ' + ranks[1].n + ' ' + ranks[2].n);
Comparable c = new Rank(5);
System.debug(c.compareTo(new Rank(2)));
