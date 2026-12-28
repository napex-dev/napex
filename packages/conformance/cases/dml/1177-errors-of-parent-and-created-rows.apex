// errors of parent and created rows: say what the case shows, then show each value with System.debug, one per line.
Opportunity parent = new Opportunity(Name = 'E418 parent', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1));
insert parent;
Account holder = new Account(Name = 'E418 holder');
insert holder;
Dml_Errors.children = true;
System.debug('a child whose parent is refused');
Sb_OppKid__c kid = new Sb_OppKid__c(Opportunity__c = parent.Id, Amount__c = 1);
for (Database.Error e : Database.insert(kid, false).getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
try {
    insert new Sb_OppKid__c(Opportunity__c = parent.Id, Amount__c = 1);
} catch (DmlException d) {
    System.debug(d.getMessage());
    for (Integer i = 0; i < d.getNumDml(); i++) System.debug(d.getDmlStatusCode(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
}
System.debug('a file whose link is refused');
ContentVersion file = new ContentVersion(Title = 'E418', PathOnClient = 'e418.txt', VersionData = Blob.valueOf('x'), FirstPublishLocationId = holder.Id);
for (Database.Error e : Database.insert(file, false).getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
try {
    insert new ContentVersion(Title = 'E418', PathOnClient = 'e418.txt', VersionData = Blob.valueOf('x'), FirstPublishLocationId = holder.Id);
} catch (DmlException d) {
    System.debug(d.getMessage().replaceAll('[a-zA-Z0-9]{18}', '<id>'));
    for (Integer i = 0; i < d.getNumDml(); i++) System.debug(d.getDmlStatusCode(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
}
