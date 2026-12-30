// In a before-save and an after-save flow, a record variable assigned from $Record, then a field of one of the two written: what the other and the saved row hold.
String one(Sb_Formula__c r) {
    return 'amount ' + r.Amount__c + ' rate ' + r.Rate__c + ' note ' + r.Note__c + ' day ' + r.Day__c;
}
void show(String head, Id id) {
    System.debug(head + ' saved ' + one([SELECT Amount__c, Rate__c, Note__c, Day__c FROM Sb_Formula__c WHERE Id = :id]));
    for (Sb_Formula__c s : [SELECT Name, Amount__c, Rate__c, Note__c, Day__c FROM Sb_Formula__c WHERE Name LIKE 'seen %']) {
        System.debug(head + ' ' + s.Name + ': $Record amount ' + s.Amount__c + ' note ' + s.Note__c + ', variable amount ' + s.Rate__c);
    }
    delete [SELECT Id FROM Sb_Formula__c WHERE Name LIKE 'seen %'];
}
for (String phase : new List<String>{ 'b', 'a' }) {
    for (String mode : new List<String>{ 'num', 'add', 'text', 'rev', 'revtext' }) {
        String head = phase + ' ' + mode;
        try {
            Sb_Formula__c row = new Sb_Formula__c(Name = 'sb-copy-' + phase + ' ' + mode, Amount__c = 1, Rate__c = 2, Note__c = 'in');
            insert row;
            System.debug(head + ' insert apex ' + one(row));
            show(head + ' insert', row.Id);
            update new Sb_Formula__c(Id = row.Id, Amount__c = 3, Rate__c = 4, Note__c = 'up');
            show(head + ' update', row.Id);
        } catch (Exception e) {
            System.debug(head + ' ' + e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
