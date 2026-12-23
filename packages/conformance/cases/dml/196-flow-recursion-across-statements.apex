// After a flow's recursive save has ended, a later statement of the same transaction saves the same record again: do the after-save flows run?
List<String> out = new List<String>();
Sb_Rec__c r = new Sb_Rec__c(Name = 'one', Mode__c = 'self', Note__c = 'first');
insert r;
delete [SELECT Id FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%'];
Dml_RecTrace.log.clear();
Sb_Rec__c again = [SELECT Id, Mode__c FROM Sb_Rec__c];
again.Note__c = 'later';
update again;
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
