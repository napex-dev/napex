// The after-insert trigger of Sb_Rec__c updates the row in Mode 'trg' (no flow does). The save the trigger starts: do the after-save flows run on it?
List<String> out = new List<String>();
insert new Sb_Rec__c(Name = 'one', Mode__c = 'trg', Note__c = 'first');
Sb_Rec__c r = [SELECT Mode__c, Note__c FROM Sb_Rec__c WHERE Name = 'one'];
out.add('B row ' + r.Mode__c + ' ' + r.Note__c);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
