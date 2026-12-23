public class ByNum implements Comparable {
  public Integer n;
  public ByNum(Integer n) { this.n = n; }
  public Integer compareTo(Object o) { return n - ((ByNum) o).n; }
}
public class Plain { public Integer n; public Plain(Integer n) { this.n = n; } }
List<String> out = new List<String>();
List<Account> accs = new List<Account>{ new Account(Name = 'Charlie'), new Account(Name = 'Alpha'), new Account(Name = 'Bravo') };
accs.sort();
for (Account a : accs) out.add('account ' + a.Name);
List<Sb_Parent__c> ps = new List<Sb_Parent__c>{ new Sb_Parent__c(Score__c = 3), new Sb_Parent__c(Score__c = 1), new Sb_Parent__c(Score__c = 2) };
ps.sort();
for (Sb_Parent__c p : ps) out.add('custom ' + p.Score__c);
List<Account> mixedNull = new List<Account>{ new Account(Name = 'B'), new Account(), new Account(Name = 'A') };
mixedNull.sort();
for (Account a : mixedNull) out.add('nullname ' + a.Name);
List<SObject> generic = new List<SObject>{ new Contact(LastName = 'Z'), new Account(Name = 'Y') };
try { generic.sort(); out.add('generic ' + generic[0].getSObjectType()); } catch (Exception e) { out.add('generic ' + e.getTypeName() + ' ' + e.getMessage()); }
List<ByNum> cs = new List<ByNum>{ new ByNum(3), new ByNum(1), new ByNum(2) };
cs.sort();
for (ByNum c : cs) out.add('comparable ' + c.n);
List<Object> objs = new List<Object>{ new ByNum(9), new ByNum(4) };
objs.sort();
out.add('comparable as Object ' + ((ByNum) objs[0]).n);
List<Plain> ns = new List<Plain>{ new Plain(2), new Plain(1) };
try { ns.sort(); out.add('plain sorted ' + ns[0].n); } catch (Exception e) { out.add('plain ' + e.getTypeName() + ' ' + e.getMessage()); }
List<Plain> one = new List<Plain>{ new Plain(1) };
try { one.sort(); out.add('plain one ok'); } catch (Exception e) { out.add('plain one ' + e.getTypeName() + ' ' + e.getMessage()); }
List<Plain> none = new List<Plain>();
try { none.sort(); out.add('plain empty ok'); } catch (Exception e) { out.add('plain empty ' + e.getTypeName() + ' ' + e.getMessage()); }
List<ByNum> withNull = new List<ByNum>{ new ByNum(1), null, new ByNum(0) };
try { withNull.sort(); out.add('null element ok ' + (withNull[0] == null)); } catch (Exception e) { out.add('null element ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
