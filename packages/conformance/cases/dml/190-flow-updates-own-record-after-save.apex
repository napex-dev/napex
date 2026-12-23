// Three after-save flows on Sb_Rec__c: Sb_Rec_A_Tally and Sb_Rec_C_Tally each make a Task naming the row they saw, Sb_Rec_B_Self
// (between them by name) updates its own record. Does a flow run again on the save the update starts, and which ones?
List<String> out = new List<String>();
Integer d0 = Limits.getDmlStatements();
insert new Sb_Rec__c(Name = 'one', Mode__c = 'self', Note__c = 'first');
out.add('A dml ' + (Limits.getDmlStatements() - d0));
Sb_Rec__c r = [SELECT Mode__c, Note__c FROM Sb_Rec__c WHERE Name = 'one'];
out.add('B row ' + r.Mode__c + ' ' + r.Note__c);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
