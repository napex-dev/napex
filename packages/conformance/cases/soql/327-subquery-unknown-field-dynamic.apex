// Unknown relationships and fields in the child subqueries of a dynamic query.
insert new Account(Name = 'Parent');
for (String q : new List<String>{
    'SELECT Id, (SELECT Nonsense__c FROM Contacts) FROM Account',
    'SELECT Id, (SELECT Id FROM Nonsense) FROM Account',
    'SELECT Id, (SELECT Id FROM Contact) FROM Account',
    'SELECT Id, (SELECT Id FROM Contacts WHERE Nonsense__c = \'x\') FROM Account'
}) {
    try {
        System.debug('rows ' + Database.query(q).size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage().replace('\n', '\\n'));
    }
}
