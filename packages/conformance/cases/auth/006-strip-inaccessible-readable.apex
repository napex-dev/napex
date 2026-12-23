// Security.stripInaccessible(READABLE, ...) for a user who can read everything the case queries: the records come back whole.
insert new List<Account>{ new Account(Name = 'Strip A', Industry = 'Energy', Phone = '555'), new Account(Name = 'Strip B', Industry = 'Banking') };
List<Account> accounts = [SELECT Id, Name, Industry, Phone FROM Account WHERE Name LIKE 'Strip %' ORDER BY Name];
SObjectAccessDecision decision = Security.stripInaccessible(AccessType.READABLE, accounts);
System.debug('type ' + decision.getRecords().getSObjectType());
System.debug('size ' + decision.getRecords().size());
System.debug('name ' + decision.getRecords()[0].get('Name'));
System.debug('industry ' + decision.getRecords()[0].get('Industry'));
System.debug('phone ' + decision.getRecords()[0].get('Phone'));
System.debug('id kept ' + (decision.getRecords()[0].Id == accounts[0].Id));
System.debug('modified ' + decision.getModifiedIndexes());
System.debug('removed ' + decision.getRemovedFields());
System.debug('same list ' + (decision.getRecords() === accounts));
System.debug('same record ' + (decision.getRecords()[0] === accounts[0]));
SObjectAccessDecision loose = Security.stripInaccessible(AccessType.READABLE, accounts, false);
System.debug('loose size ' + loose.getRecords().size());
Account single = [SELECT Id, Name FROM Account WHERE Name = 'Strip A'];
System.debug('single ' + Security.stripInaccessible(AccessType.READABLE, new List<Account>{ single }).getRecords()[0].get('Name'));
System.debug('empty ' + Security.stripInaccessible(AccessType.READABLE, new List<Account>()).getRecords().size());
try {
    Security.stripInaccessible(null, accounts);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Security.stripInaccessible(AccessType.READABLE, null);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
