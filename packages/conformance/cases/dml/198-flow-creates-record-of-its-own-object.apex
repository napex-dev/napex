// Sb_Rec_B_Self creates a second Sb_Rec__c in Mode 'make'. That row is a new save started by a flow: do the after-save flows run for it?
List<String> out = new List<String>();
insert new Sb_Rec__c(Name = 'one', Mode__c = 'make', Note__c = 'first');
List<String> rows = new List<String>();
for (Sb_Rec__c r : [SELECT Name, Mode__c, Note__c FROM Sb_Rec__c ORDER BY Name]) rows.add(r.Name + '/' + r.Mode__c + '/' + r.Note__c);
out.add('B rows ' + rows);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
