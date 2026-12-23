Trg_Handler.mode = 'rejectAfter';
List<Sb_Trig__c> rows = new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A', Count__c = 1), new Sb_Trig__c(Code__c = 'B', Count__c = -1) };
try {
    insert rows;
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getDmlIndex(0));
}
System.debug(rows[0].Id);
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
List<Database.SaveResult> results = Database.insert(new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'C', Count__c = 1), new Sb_Trig__c(Code__c = 'D', Count__c = -1) }, false);
for (Database.SaveResult res : results) System.debug(res.isSuccess() + ' ' + res.getErrors());
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
