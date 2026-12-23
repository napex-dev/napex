Sb_Trig__c a = new Sb_Trig__c(Code__c = 'A', Count__c = 1);
Sb_Trig__c b = new Sb_Trig__c(Code__c = 'B', Count__c = -1);
insert new List<Sb_Trig__c>{ a, b };
Trg_Handler.mode = 'reject';
a.Count__c = -5;
for (Database.SaveResult res : Database.update(new List<Sb_Trig__c>{ a, b }, false)) System.debug(res.isSuccess() + ' ' + res.getErrors());
try {
    delete b;
} catch (DmlException e) {
    System.debug(e.getMessage());
}
System.debug([SELECT Code__c, Count__c FROM Sb_Trig__c ORDER BY Code__c]);
