Trg_Handler.mode = 'throw';
try {
    insert new Sb_Trig__c(Code__c = 'A');
} catch (Exception e) {
    System.debug(e.getTypeName());
    System.debug(e.getMessage());
    System.debug(e.getLineNumber());
    System.debug(e.getStackTraceString());
    System.debug(e.getCause());
}
List<Database.SaveResult> results = Database.insert(new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'B') }, false);
System.debug(results[0].getErrors());
