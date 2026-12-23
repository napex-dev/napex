// An after insert trigger that inserts a record of its own object, with no guard but a stop at 120 runs: the platform's trigger depth limit.
Trg_Handler.mode = 'deep';
try {
    insert new Sb_Trig__c(Code__c = 'D0');
    System.debug('1 no error');
} catch (Exception e) {
    System.debug('1 ' + e.getTypeName() + ' | ' + e.getMessage());
}
System.debug('2 runs=' + Trg_Handler.runs);
System.debug('3 stored ' + [SELECT COUNT() FROM Sb_Trig__c]);
Trg_Handler.mode = 'deep';
Trg_Handler.runs = 0;
Database.SaveResult sr = Database.insert(new Sb_Trig__c(Code__c = 'D0'), false);
System.debug('4 partial: ' + sr.isSuccess() + ' ' + (sr.isSuccess() ? '' : sr.getErrors()[0].getStatusCode() + ' | ' + sr.getErrors()[0].getMessage()) + ' runs=' + Trg_Handler.runs);
