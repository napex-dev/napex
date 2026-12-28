// The errors on a record after an all-or-none save that two validation rules refused, each on its own field.
Sb_Parent__c locked = new Sb_Parent__c(Name = 'locked parent', Tier__c = 'locked');
insert locked;
Sb_Rule__c rule = new Sb_Rule__c(Name = 'r418', Parent__c = locked.Id, Status__c = 'Active', Req__c = 'x', ReqPick__c = 'One', Kind__c = 'Fixed');
for (Database.Error e : Database.insert(rule, false).getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
System.debug('record ' + rule.getErrors().size());
try {
    insert rule;
} catch (DmlException d) {
    System.debug(d.getMessage());
    System.debug(d.getNumDml() + ' | ' + d.getDmlFieldNames(0));
}
System.debug('record ' + rule.getErrors().size());
for (Database.Error e : rule.getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
