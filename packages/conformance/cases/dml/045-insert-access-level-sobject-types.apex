List<String> out = new List<String>();
for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
  String n = lvl == AccessLevel.USER_MODE ? 'USER' : 'SYSTEM';
  try { Database.SaveResult r = Database.insert(new Account(Name = n + ' single'), lvl); out.add(n + ' account ' + r.isSuccess() + ' ' + (r.getId() != null)); } catch (Exception e) { out.add(n + ' account ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = n + ' a'), new Account(Name = n + ' b') }, lvl); out.add(n + ' list ' + rs.size() + ' ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess()); } catch (Exception e) { out.add(n + ' list ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { Database.SaveResult r = Database.insert(new Sb_Parent__c(Score__c = 1), lvl); out.add(n + ' custom ' + r.isSuccess()); } catch (Exception e) { out.add(n + ' custom ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { List<Database.SaveResult> rs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Score__c = 2), new Sb_Parent__c(Score__c = 3) }, lvl); out.add(n + ' custom list ' + rs.size() + ' ' + rs[1].isSuccess()); } catch (Exception e) { out.add(n + ' custom list ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { List<Database.SaveResult> rs = Database.insert(new List<SObject>{ new Account(Name = n + ' g'), new Sb_Parent__c(Score__c = 4) }, lvl); out.add(n + ' generic list ' + rs.size()); } catch (Exception e) { out.add(n + ' generic list ' + e.getTypeName() + ' ' + e.getMessage()); }
  // allOrNone overload
  for (Boolean aon : new List<Boolean>{ true, false }) {
    String k = n + ' allOrNone=' + aon;
    try { Database.SaveResult r = Database.insert(new Account(Name = k), aon, lvl); out.add(k + ' account ' + r.isSuccess()); } catch (Exception e) { out.add(k + ' account ' + e.getTypeName() + ' ' + e.getMessage()); }
    try { List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = k + ' a'), new Account() }, aon, lvl); out.add(k + ' list ' + rs.size() + ' ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess() + ' ' + (rs[1].isSuccess() ? '' : String.valueOf(rs[1].getErrors()[0].getStatusCode()))); } catch (Exception e) { out.add(k + ' list ' + e.getTypeName() + ' ' + e.getMessage()); }
    try { Database.SaveResult r = Database.insert(new Sb_Parent__c(Score__c = 5), aon, lvl); out.add(k + ' custom ' + r.isSuccess()); } catch (Exception e) { out.add(k + ' custom ' + e.getTypeName() + ' ' + e.getMessage()); }
    try { List<Database.SaveResult> rs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Score__c = 6) }, aon, lvl); out.add(k + ' custom list ' + rs.size()); } catch (Exception e) { out.add(k + ' custom list ' + e.getTypeName() + ' ' + e.getMessage()); }
  }
}
out.add('accounts ' + [SELECT COUNT() FROM Account]);
out.add('parents ' + [SELECT COUNT() FROM Sb_Parent__c]);
for (String s : out) System.debug(s);
