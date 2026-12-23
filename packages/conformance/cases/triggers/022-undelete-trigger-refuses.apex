// addError in an after undelete trigger: the record stays deleted, the other one comes back, and the statement form throws.
Sb_Trig__c ok = new Sb_Trig__c(Code__c = 'OK', Count__c = 1);
Sb_Trig__c bad = new Sb_Trig__c(Code__c = 'BAD', Count__c = -1);
insert new List<Sb_Trig__c>{ ok, bad };
delete new List<Sb_Trig__c>{ ok, bad };
Trg_Handler.mode = 'rejectAfter';
List<Database.UndeleteResult> res = Database.undelete(new List<Sb_Trig__c>{ ok, bad }, false);
for (Integer i = 0; i < res.size(); i++) System.debug('1 result ' + i + ' ' + res[i].isSuccess() + ' ' + (res[i].isSuccess() ? '' : res[i].getErrors()[0].getStatusCode() + ' | ' + res[i].getErrors()[0].getMessage()));
for (Sb_Trig__c t : [SELECT Code__c FROM Sb_Trig__c WHERE Id IN :new List<Id>{ ok.Id, bad.Id } ORDER BY Code__c]) System.debug('2 stored ' + t.Code__c);
try {
    undelete bad;
} catch (DmlException e) {
    System.debug('3 undelete statement: ' + e.getDmlType(0) + ' | ' + e.getDmlMessage(0) + ' | ' + e.getNumDml());
}
System.debug('4 stored ' + [SELECT COUNT() FROM Sb_Trig__c WHERE Id = :bad.Id]);
