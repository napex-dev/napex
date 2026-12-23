// Two after-save flows on Sb_Alert__c. Sb_Alert_After_Update (Code__c = afs) assigns $Record.Code__c (afs- and the name) and then runs Update Records of $Record with no field assignments.
// Sb_Alert_After_Assign (Code__c = asg) assigns $Record.Code__c, then makes a Task from it, and has no update. What is stored, how many DML statements run, and which triggers run again?
List<String> out = new List<String>();
Integer d0 = Limits.getDmlStatements();
Database.SaveResult r1 = Database.insert(new Sb_Alert__c(Name = 'one', Code__c = 'afs'), false);
out.add('A success ' + r1.isSuccess());
if (!r1.isSuccess()) out.add('A error ' + r1.getErrors()[0].getMessage());
out.add('A dml ' + (Limits.getDmlStatements() - d0));
out.add('A code ' + [SELECT Code__c FROM Sb_Alert__c WHERE Id = :r1.getId()].Code__c);
for (String s : Dml_AlertTrace.log) out.add('A trg ' + s);
Dml_AlertTrace.log.clear();
Database.SaveResult r2 = Database.insert(new Sb_Alert__c(Name = 'two', Code__c = 'asg'), false);
out.add('B success ' + r2.isSuccess());
out.add('B code ' + [SELECT Code__c FROM Sb_Alert__c WHERE Id = :r2.getId()].Code__c);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject = 'asg-done']) subjects.add(t.Subject);
out.add('B tasks ' + subjects);
for (String s : Dml_AlertTrace.log) out.add('B trg ' + s);
Dml_AlertTrace.log.clear();
insert new List<Sb_Alert__c>{ new Sb_Alert__c(Name = 'three', Code__c = 'afs'), new Sb_Alert__c(Name = 'four', Code__c = 'afs') };
List<String> codes = new List<String>();
for (Sb_Alert__c a : [SELECT Name, Code__c FROM Sb_Alert__c WHERE Name IN ('three', 'four') ORDER BY Name]) codes.add(a.Name + '=' + a.Code__c);
out.add('C codes ' + codes);
for (String s : Dml_AlertTrace.log) out.add('C trg ' + s);
for (String s : out) System.debug(s);
