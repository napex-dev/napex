// Inserting a master-detail child whose master was deleted in the same transaction.
Sb_Parent__c p = new Sb_Parent__c(Name = 'Dml135');
insert p;
Id parentId = p.Id;
delete p;
try {
    insert new Sb_Child__c(Parent__c = parentId);
    System.debug('inserted');
} catch (DmlException e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
    System.debug(e.getDmlType(0) + ' ' + e.getDmlFieldNames(0));
}
Database.SaveResult r = Database.insert(new Sb_Child__c(Parent__c = parentId), false);
System.debug(r.isSuccess() + ' ' + r.getErrors().size());
if (!r.getErrors().isEmpty()) {
    System.debug(r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getFields() + ' ' + r.getErrors()[0].getMessage());
}
System.debug([SELECT COUNT() FROM Sb_Child__c WHERE Parent__c = :parentId]);
