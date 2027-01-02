// The child rows of a record in a for loop over a query, where they are not all at hand, read through getPopulatedFieldsAsMap, and the same of a record read from JSON that says it is not done.
Account a = new Account(Name = 'Sbp');
insert a;
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 250; i++) rows.add(new Task(Subject = 'Sbp', WhatId = a.Id));
insert rows;
for (Account held : [SELECT Id, (SELECT Id FROM Tasks) FROM Account WHERE Name = 'Sbp']) {
    try {
        Object kids = held.getPopulatedFieldsAsMap().get('Tasks');
        System.debug('populated ' + ((List<SObject>) kids).size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
String text = '{"attributes":{"type":"Account"},"Tasks":{"totalSize":5,"done":false,"records":[{"attributes":{"type":"Task"},"Subject":"Sbp"}]}}';
Account read = (Account) JSON.deserialize(text, Account.class);
try {
    System.debug('getSObjects ' + read.getSObjects('Tasks').size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
delete rows;
delete a;
