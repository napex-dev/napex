Account a = new Account(Name = 'Acme');
insert a;
String uid = String.valueOf(UserInfo.getUserId());
String lit15 = uid.substring(0, 15);
String none = '005000000000000';
List<String> uids = new List<String>{ uid };
Set<String> noneSet = new Set<String>{ none };
List<String> out = new List<String>();
for (String f : new List<String>{ 'OwnerId', 'CreatedById' }) {
  out.add(f + ' = bind ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = :uid').size());
  out.add(f + ' != bind ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' != :uid').size());
  out.add(f + ' = other ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = :none').size());
  out.add(f + ' != other ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' != :none').size());
  out.add(f + ' IN list ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' IN :uids').size());
  out.add(f + ' IN set ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' IN :noneSet').size());
  out.add(f + ' NOT IN list ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' NOT IN :uids').size());
  out.add(f + ' = lit15 ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = :lit15').size());
  out.add(f + ' = literal ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = \'' + uid + '\'').size());
  out.add(f + ' != literal ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' != \'' + uid + '\'').size());
  out.add(f + ' IN literal ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' IN (\'' + uid + '\', \'' + none + '\')').size());
  out.add(f + ' = null ' + Database.query('SELECT Id FROM Account WHERE ' + f + ' = null').size());
}
// inline forms, as a query builder renders them
out.add('inline = bind ' + [SELECT Id FROM Account WHERE OwnerId = :uid].size());
out.add('inline != bind ' + [SELECT Id FROM Account WHERE CreatedById != :uid].size());
out.add('inline IN bind ' + [SELECT Id FROM Account WHERE OwnerId IN :uids].size());
out.add('inline = literal ' + [SELECT Id FROM Account WHERE OwnerId = '005000000000000'].size());
out.add('inline != literal ' + [SELECT Id FROM Account WHERE CreatedById != '005000000000000'].size());
out.add('inline IN literal ' + [SELECT Id FROM Account WHERE OwnerId IN ('005000000000000')].size());
try { Database.query('SELECT Id FROM Account WHERE OwnerId = \'abc\''); out.add('bad literal ok'); } catch (Exception e) { out.add('bad literal ' + e.getTypeName() + ' ' + e.getMessage()); }
String bad = 'abc';
try { Database.query('SELECT Id FROM Account WHERE OwnerId = :bad'); out.add('bad bind ok'); } catch (Exception e) { out.add('bad bind ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
