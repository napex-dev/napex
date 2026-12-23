// A share of a custom object's record at a level its organization-wide default already gives: Sb_Parent__c is public read/write inside and private outside (so it has a share object), Sb_Readonly__c is public read only.
// Each level with a public group, then a level that is refused for two reasons (the record's owner), a row without a level, and an update of a stored row down to the default's level.
List<String> out = new List<String>();
Id grp = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_ShRuleTo'].Id;
Id me = UserInfo.getUserId();
Sb_Parent__c open = new Sb_Parent__c(Name = 'open');
insert open;
Sb_Readonly__c ro = new Sb_Readonly__c(Name = 'ro');
insert ro;
List<SObject> rows = new List<SObject>();
List<String> names = new List<String>();
for (String level : new List<String>{ 'Read', 'Edit', 'All' }) {
  rows.add(new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = grp, AccessLevel = level, RowCause = 'Manual'));
  names.add('open ' + level);
}
rows.add(new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = grp, AccessLevel = 'Read'));
names.add('open Read no cause');
rows.add(new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = me, AccessLevel = 'Read'));
names.add('open Read owner');
for (String level : new List<String>{ 'Read', 'Edit', 'All' }) {
  rows.add(new Sb_Readonly__Share(ParentId = ro.Id, UserOrGroupId = grp, AccessLevel = level));
  names.add('readonly ' + level);
}
rows.add(new Sb_Readonly__Share(ParentId = ro.Id, UserOrGroupId = me, AccessLevel = 'Read'));
names.add('readonly Read owner');
for (Integer i = 0; i < rows.size(); i++) {
  Database.SaveResult r = Database.insert(rows[i], false);
  String line = names[i] + ': ' + r.isSuccess();
  for (Database.Error e : r.getErrors()) line += ' | ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields();
  out.add(line);
}
try {
  insert new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = grp, AccessLevel = 'Read');
  out.add('thrown: nothing');
} catch (DmlException e) { out.add('thrown: ' + e.getMessage()); }
for (Sb_Readonly__Share s : [SELECT Id, AccessLevel FROM Sb_Readonly__Share WHERE ParentId = :ro.Id AND RowCause = 'Manual']) {
  out.add('stored ' + s.AccessLevel);
  s.AccessLevel = 'Read';
  Database.SaveResult r = Database.update(s, false);
  String line = 'update to Read: ' + r.isSuccess();
  for (Database.Error e : r.getErrors()) line += ' | ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields();
  out.add(line);
}
out.add('open rows ' + [SELECT COUNT() FROM Sb_Parent__Share WHERE ParentId = :open.Id]);
for (String s : out) System.debug(s);
