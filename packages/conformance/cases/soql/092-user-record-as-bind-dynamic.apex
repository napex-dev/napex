List<String> out = new List<String>();
insert new Account(Name = 'Acme');
User me = [SELECT Id, Username FROM User WHERE Id = :UserInfo.getUserId()];
User userRecord = me;
List<User> listOfUsers = new List<User>{ me };
Set<User> setOfUsers = new Set<User>{ me };
User blank = new User();
Map<String, Object> b1 = new Map<String, Object>{ 'userRecord' => userRecord };
Map<String, Object> b2 = new Map<String, Object>{ 'listOfUsers' => listOfUsers };
Map<String, Object> b3 = new Map<String, Object>{ 'blank' => blank };
for (String f : new List<String>{ 'OwnerId', 'CreatedById' }) {
  try { out.add(f + ' = record ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = :userRecord').size()); } catch (Exception e) { out.add(f + ' = record ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' != record ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' != :userRecord').size()); } catch (Exception e) { out.add(f + ' != record ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' IN list ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' IN :listOfUsers').size()); } catch (Exception e) { out.add(f + ' IN list ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' IN set ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' IN :setOfUsers').size()); } catch (Exception e) { out.add(f + ' IN set ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' NOT IN list ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' NOT IN :listOfUsers').size()); } catch (Exception e) { out.add(f + ' NOT IN list ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' = blank ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = :blank').size()); } catch (Exception e) { out.add(f + ' = blank ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' binds record ' + Database.queryWithBinds('SELECT Id FROM Account WHERE ' + f + ' = :userRecord', b1, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(f + ' binds record ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' binds != record ' + Database.queryWithBinds('SELECT Id FROM Account WHERE ' + f + ' != :userRecord', b1, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(f + ' binds != record ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' binds IN list ' + Database.queryWithBinds('SELECT Id FROM Account WHERE ' + f + ' IN :listOfUsers', b2, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(f + ' binds IN list ' + e.getTypeName() + ' ' + e.getMessage()); }
  try { out.add(f + ' binds blank ' + Database.queryWithBinds('SELECT Id FROM Account WHERE ' + f + ' = :blank', b3, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(f + ' binds blank ' + e.getTypeName() + ' ' + e.getMessage()); }
}
try { out.add('user field ' + Database.query('SELECT Id FROM Account WHERE Name = :userRecord').size()); } catch (Exception e) { out.add('user field ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('user in User query ' + Database.query('SELECT Id FROM User WHERE Id = :userRecord').size()); } catch (Exception e) { out.add('user in User query ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
