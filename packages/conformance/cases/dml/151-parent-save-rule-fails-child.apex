// A validation rule of the parent that the parent save fails refuses the child's DML.
List<String> out = new List<String>();
Dml_RollTrace.mute = true;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
insert top;
Sb_Roll__c a = new Sb_Roll__c(Name = 'A', Top__c = top.Id);
Sb_Roll__c b = new Sb_Roll__c(Name = 'B', Top__c = top.Id);
insert new List<Sb_Roll__c>{ a, b };

Database.SaveResult r = Database.insert(new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 101), false);
out.add('1 over the cap ok ' + r.isSuccess() + ' id ' + r.getId());
for (Database.Error e : r.getErrors()) out.add('1 ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());

try { insert new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 101); out.add('2 ok'); }
catch (DmlException ex) { out.add('2 ' + ex.getNumDml() + ' | ' + ex.getDmlType(0) + ' | ' + ex.getDmlFieldNames(0) + ' | ' + ex.getDmlMessage(0) + ' | ' + ex.getMessage()); }
out.add('2 kids stored ' + [SELECT COUNT() FROM Sb_RollKid__c]);

List<Sb_RollKid__c> four = new List<Sb_RollKid__c>();
for (Integer i = 0; i < 4; i++) four.add(new Sb_RollKid__c(Roll__c = b.Id, Amount__c = 1));
for (Database.SaveResult s : Database.insert(four, false)) out.add('3 rule with an error field ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getStatusCode() + ' | ' + s.getErrors()[0].getMessage() + ' | ' + s.getErrors()[0].getFields()));
out.add('3 kids stored ' + [SELECT COUNT() FROM Sb_RollKid__c]);

Dml_RollTrace.mute = false;
System.debug('--- partial: a kid that fits A and one that breaks B');
List<Database.SaveResult> mixed = Database.insert(new List<Sb_RollKid__c>{ new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 5), new Sb_RollKid__c(Roll__c = b.Id, Amount__c = 200), new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 6) }, false);
Dml_RollTrace.mute = true;
for (Database.SaveResult s : mixed) out.add('4 partial ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getMessage()));
out.add('4 sums ' + [SELECT Sum__c FROM Sb_Roll__c WHERE Id = :a.Id].Sum__c + ' ' + [SELECT Sum__c FROM Sb_Roll__c WHERE Id = :b.Id].Sum__c);

Dml_RollTrace.mute = false;
System.debug('--- partial: two kids of A that break it together');
List<Database.SaveResult> together = Database.insert(new List<Sb_RollKid__c>{ new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 50), new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 60) }, false);
Dml_RollTrace.mute = true;
for (Database.SaveResult s : together) out.add('5 together ' + s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getMessage()));

delete [SELECT Id FROM Sb_RollKid__c];
Sb_RollKid__c five = new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 5);
insert five;
five.Amount__c = 500;
Database.SaveResult u = Database.update(five, false);
out.add('6 update over the cap ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getStatusCode() + ' | ' + u.getErrors()[0].getMessage() + ' | ' + u.getErrors()[0].getFields()));
try { update five; out.add('7 ok'); }
catch (DmlException ex) { out.add('7 ' + ex.getMessage().replace(five.Id, '<kid>')); }
out.add('7 in memory ' + five.Amount__c + ' stored ' + [SELECT Amount__c FROM Sb_RollKid__c WHERE Id = :five.Id].Amount__c);

Sb_RollKid__c ninety = new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 80);
insert ninety;
delete ninety;
insert new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 30);
Database.UndeleteResult back = Database.undelete(ninety, false);
out.add('8 undelete over the cap ' + back.isSuccess() + ' ' + (back.isSuccess() ? '' : back.getErrors()[0].getStatusCode() + ' | ' + back.getErrors()[0].getMessage() + ' | ' + back.getErrors()[0].getFields()));
try { undelete ninety; out.add('9 ok'); }
catch (DmlException ex) { out.add('9 ' + ex.getMessage().replace(ninety.Id, '<kid>')); }
out.add('9 sum of A ' + [SELECT Sum__c FROM Sb_Roll__c WHERE Id = :a.Id].Sum__c);
for (String s : out) System.debug(s);
