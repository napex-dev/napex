try {
    insert new Sb_Trig__c(Count__c = 1);
} catch (DmlException e) {
    System.debug(e.getMessage());
}
Trg_Handler.mode = 'fill';
Sb_Trig__c r = new Sb_Trig__c(Count__c = 2);
insert r;
System.debug(r.Code__c);
System.debug([SELECT Code__c FROM Sb_Trig__c WHERE Id = :r.Id].Code__c);
