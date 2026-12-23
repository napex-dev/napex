// Before-save flows on Sb_Flow__c: Sb_Rev_Bs_1 (entry Mode__c = rev_bs1, runs first by name) sets $Record.Mode__c to rev_bs2; Sb_Rev_Bs_2 (entry Mode__c = rev_bs2) sets Note__c to 'second ran'.
// Are the entry conditions of the second flow read from the record as the first flow left it, or as it was saved?
List<String> out = new List<String>();
insert new Sb_Flow__c(Name = 'chain', Mode__c = 'rev_bs1');
Sb_Flow__c a = [SELECT Mode__c, Note__c FROM Sb_Flow__c WHERE Name = 'chain'];
out.add('A first met: mode ' + a.Mode__c + ', note ' + a.Note__c);
insert new Sb_Flow__c(Name = 'direct', Mode__c = 'rev_bs2');
Sb_Flow__c b = [SELECT Mode__c, Note__c FROM Sb_Flow__c WHERE Name = 'direct'];
out.add('B direct: mode ' + b.Mode__c + ', note ' + b.Note__c);
for (String s : out) System.debug(s);
