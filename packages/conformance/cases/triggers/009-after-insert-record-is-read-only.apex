Trg_Handler.mode = 'writeAfter';
try {
    insert new Sb_Trig__c(Code__c = 'A');
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getDmlType(0));
    System.debug(e.getDmlMessage(0));
}
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
