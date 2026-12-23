public class Ov {
  public String f(Id i) { return 'Id'; }
  public String f(SObject s) { return 'SObject'; }
  public String f(List<SObject> l) { return 'List<SObject>'; }
  public String f(Map<Id, SObject> m) { return 'Map<Id,SObject>'; }
  public String f(System.Iterable<Id> i) { return 'Iterable<Id>'; }
  public String viaId(Id i) { return f(i); }
}
Id nullId = null;
Id userId = UserInfo.getUserId();
System.debug(new Ov().f(nullId));
System.debug(new Ov().f(userId));
System.debug(new Ov().viaId(null));
System.debug(new Ov().viaId(userId));
System.debug(new Ov().f(new Account()));
System.debug(new Ov().f(new List<Account>()));
System.debug(new Ov().f(new Set<Id>()));
