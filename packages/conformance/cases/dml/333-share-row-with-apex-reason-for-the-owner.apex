// A share row of a private custom object for the record's own owner, once with the Manual cause (refused, dml/146) and once with an Apex sharing reason, as Nebula Logger shares a log with its logging user.
Sb_Private__c rec = new Sb_Private__c(Name = 'reasoned');
insert rec;
Id me = UserInfo.getUserId();
Sb_Private__Share manual = new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = me, AccessLevel = 'Read');
Sb_Private__Share reasoned = new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = me, AccessLevel = 'Read', RowCause = Schema.Sb_Private__Share.RowCause.Sb_Reason__c);
List<Database.SaveResult> results = Database.insert(new List<Sb_Private__Share>{ manual, reasoned }, false);
for (Database.SaveResult r : results) {
  System.debug('success ' + r.isSuccess());
  for (Database.Error e : r.getErrors()) System.debug('error ' + e.getStatusCode() + ' ' + e.getMessage());
}
List<String> rows = new List<String>();
for (Sb_Private__Share s : [SELECT AccessLevel, RowCause FROM Sb_Private__Share WHERE ParentId = :rec.Id ORDER BY RowCause]) rows.add(s.AccessLevel + '/' + s.RowCause);
System.debug(rows);
Database.SaveResult again = Database.insert(new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = me, AccessLevel = 'Edit', RowCause = Schema.Sb_Private__Share.RowCause.Sb_Reason__c), false);
System.debug('second with the reason ' + again.isSuccess());
rows = new List<String>();
for (Sb_Private__Share s : [SELECT AccessLevel, RowCause FROM Sb_Private__Share WHERE ParentId = :rec.Id ORDER BY RowCause]) rows.add(s.AccessLevel + '/' + s.RowCause);
System.debug(rows);
