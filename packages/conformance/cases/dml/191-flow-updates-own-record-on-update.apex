// The same flows on an update: the row is inserted without triggering Sb_Rec_B_Self, then updated into Mode 'self'.
List<String> out = new List<String>();
Sb_Rec__c r = new Sb_Rec__c(Name = 'one', Mode__c = 'other', Note__c = 'first');
insert r;
delete [SELECT Id FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%'];
Dml_RecTrace.log.clear();
r.Mode__c = 'self';
Integer d0 = Limits.getDmlStatements();
update r;
out.add('A dml ' + (Limits.getDmlStatements() - d0));
Sb_Rec__c got = [SELECT Mode__c, Note__c FROM Sb_Rec__c WHERE Name = 'one'];
out.add('B row ' + got.Mode__c + ' ' + got.Note__c + ' caller ' + r.Mode__c + ' ' + r.Note__c);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
