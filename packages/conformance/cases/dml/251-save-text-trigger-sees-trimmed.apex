// Saving text: what a before and an after trigger see of '' and padded text, and what the caller's record holds after the insert.
Sb_Rec__c r = new Sb_Rec__c(Name = ' pad ', Note__c = '');
insert r;
for (String l : Dml_RecTrace.log) System.debug(l);
System.debug('caller: [' + r.Name + '] ' + (r.Note__c == null ? 'null' : '[' + r.Note__c + ']'));
System.debug('stored: [' + [SELECT Name FROM Sb_Rec__c WHERE Id = :r.Id].Name + ']');
