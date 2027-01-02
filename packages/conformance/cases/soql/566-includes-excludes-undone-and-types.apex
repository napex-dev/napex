// Whether an entry stays known once its save is undone, and which field types INCLUDES and EXCLUDES accept.
insert new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r', Multi__c = 'Red'),
    new Sb_FiltType__c(Name = 's', Multi__c = 'Blue'),
    new Sb_FiltType__c(Name = 'n')
};
String unlisted() {
    return 'U' + Crypto.getRandomLong();
}
String names(String condition, String value) {
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_FiltType__c WHERE ' + condition + ' ORDER BY Name')) found += (String) r.get('Name');
        return found;
    } catch (Exception e) {
        return e.getTypeName();
    }
}
void ask(String label, String value) {
    System.debug(label + ' joined=' + names('Multi__c INCLUDES (:value)', 'Red;' + value) + ' notin=' + names('(NOT Multi__c INCLUDES (:value))', value) + ' in=' + names('Multi__c INCLUDES (:value)', value) + ' ex=' + names('Multi__c EXCLUDES (:value)', value));
}

String rolled = unlisted();
Savepoint before = Database.setSavepoint();
insert new Sb_FiltType__c(Name = 'u', Multi__c = rolled);
Database.rollback(before);
ask('rolled back', rolled);

String failed = unlisted();
try {
    insert new List<Sb_FiltType__c>{ new Sb_FiltType__c(Name = 'u', Multi__c = failed), new Sb_FiltType__c(Name = 'x'.repeat(81)) };
} catch (DmlException e) {
    System.debug('insert failed ' + e.getDmlType(0));
}
ask('failed insert', failed);

String assigned = unlisted();
Sb_FiltType__c memory = new Sb_FiltType__c(Multi__c = assigned);
ask('only assigned', assigned);

ask('never mentioned', unlisted());

String kept = unlisted();
insert new Sb_FiltType__c(Name = 'k', Multi__c = kept);
ask('stored and kept', kept);
// next transaction
void ask(String field, String source) {
    for (String operator : new List<String>{ 'INCLUDES', 'EXCLUDES' }) {
        String condition = field + ' ' + operator + ' (\'' + (field.startsWith('toLabel') ? 'Red' : 'x') + '\')';
        try {
            Database.query('SELECT Id FROM ' + source + ' WHERE ' + condition + ' LIMIT 1');
            System.debug(source + ' ' + condition + ' -> accepted');
        } catch (Exception e) {
            System.debug(source + ' ' + condition + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
for (String field : new List<String>{ 'Id', 'Name', 'Kin__c', 'Amount__c', 'Money__c', 'Rate__c', 'Day__c', 'At__c', 'Clock__c', 'Flag__c', 'Mail__c', 'Phone__c', 'Site__c', 'Memo__c', 'Text__c', 'State__c', 'toLabel(Multi__c)' }) {
    ask(field, 'Sb_Prior__c');
}
ask('Long__c', 'Sb_FiltType__c');
ask('NumberOfEmployees', 'Account');
ask('AnnualRevenue', 'Account');
ask('BillingLatitude', 'Account');
ask('BillingAddress', 'Account');
ask('Subject', 'Task');
ask('Body', 'Attachment');
