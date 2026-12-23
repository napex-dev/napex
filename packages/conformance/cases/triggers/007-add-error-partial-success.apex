Trg_Handler.mode = 'reject';
List<Sb_Trig__c> rows = new List<Sb_Trig__c>{
    new Sb_Trig__c(Code__c = 'A', Count__c = 1),
    new Sb_Trig__c(Code__c = 'B', Count__c = -1),
    new Sb_Trig__c(Code__c = 'C', Count__c = 3)
};
List<Database.SaveResult> results = Database.insert(rows, false);
for (Database.SaveResult res : results) System.debug(res.isSuccess() + ' ' + res.getErrors());
System.debug(Trg_Handler.runs);
System.debug(rows[1].Id);
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
