Trg_Handler.mode = 'reject';
List<Sb_Trig__c> rows = new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A', Count__c = 1), new Sb_Trig__c(Code__c = 'B', Count__c = -1) };
try {
    insert rows;
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getNumDml());
    System.debug(e.getDmlType(0));
    System.debug(e.getDmlIndex(0));
    System.debug(e.getDmlMessage(0));
    System.debug(e.getDmlFieldNames(0));
}
System.debug(rows[0].Id);
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
