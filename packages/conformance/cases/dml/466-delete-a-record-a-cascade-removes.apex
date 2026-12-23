// Explicit deletes of detail records that the master's delete removes: before the cascade, after it in the master's triggers, and after the transaction.
for (String mode : new List<String>{ 'ndc-none', 'ndc-before', 'ndc-held' }) {
    Dml_NestLog.log.clear();
    Sb_Parent__c p = new Sb_Parent__c(Name = mode);
    insert p;
    List<Sb_Child__c> kids = new List<Sb_Child__c>{ new Sb_Child__c(Parent__c = p.Id), new Sb_Child__c(Parent__c = p.Id) };
    insert kids;
    try {
        delete p;
        System.debug(mode + ' outer delete ok');
    } catch (Exception e) {
        System.debug(mode + ' ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
    }
    Dml_NestLog.remove('later', kids[0].clone(true));
    for (String line : Dml_NestLog.log) System.debug(mode + ' | ' + line);
    undelete p;
    System.debug(mode + ' children back ' + [SELECT COUNT() FROM Sb_Child__c WHERE Parent__c = :p.Id]);
}
