// SObject.addError(String fieldName, String message) in a before trigger (Dml_RecTrg, Mode__c fieldbad): the field and message on the save result.
Database.SaveResult r = Database.insert(new Sb_Rec__c(Mode__c = 'fieldbad'), false);
System.debug('success ' + r.isSuccess());
for (Database.Error e : r.getErrors()) {
    System.debug('error ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
}
try {
    insert new Sb_Rec__c(Mode__c = 'fieldbad');
} catch (DmlException e) {
    System.debug('dml ' + e.getDmlType(0) + ' | ' + e.getDmlFieldNames(0) + ' | ' + e.getDmlMessage(0));
    System.debug('message ' + e.getMessage());
}
