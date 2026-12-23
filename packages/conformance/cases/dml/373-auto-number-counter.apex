// The auto number counter: numbers follow the order of the list; a rolled-back insert uses one up, a refused insert none; custom validation does not see the value; a partial insert that retries uses up the first attempt's.
Integer numberOf(Id record) {
    return Integer.valueOf([SELECT Plain__c FROM Sb_Auto__c WHERE Id = :record].Plain__c);
}
Integer next(Integer last) {
    Sb_Auto__c probe = new Sb_Auto__c(Name = 'next');
    insert probe;
    return numberOf(probe.Id);
}
Sb_Auto__c first = new Sb_Auto__c(Name = 'first');
insert first;
Integer last = numberOf(first.Id);
Integer n = next(last);
System.debug(n - last);
last = n;

Savepoint sp = Database.setSavepoint();
Sb_Auto__c rolled = new Sb_Auto__c(Name = 'rolled');
insert rolled;
System.debug(numberOf(rolled.Id) - last);
Database.rollback(sp);
n = next(last);
System.debug(n - last);
last = n;

for (String name : new List<String>{ 'refuse', 'seeBlank', 'seeSet' }) {
    Sb_Auto__c row = new Sb_Auto__c(Name = name);
    Boolean saved = Database.insert(row, false).isSuccess();
    System.debug(saved);
    n = next(last);
    System.debug(n - last);
    last = n;
}

List<Sb_Auto__c> rows = new List<Sb_Auto__c>{ new Sb_Auto__c(Name = 'z'), new Sb_Auto__c(Name = 'a'), new Sb_Auto__c(Name = 'm') };
insert rows;
for (Sb_Auto__c row : rows) {
    System.debug(numberOf(row.Id) - last);
}
last = numberOf(rows[2].Id);

rows = new List<Sb_Auto__c>{ new Sb_Auto__c(Name = 'z'), new Sb_Auto__c(Name = 'refuse'), new Sb_Auto__c(Name = 'a') };
Database.insert(rows, false);
System.debug(numberOf(rows[0].Id) - last);
System.debug(numberOf(rows[2].Id) - last);
last = numberOf(rows[2].Id);

rows = new List<Sb_Auto__c>{ new Sb_Auto__c(Name = 'z'), new Sb_Auto__c(Name = 'refuse') };
try {
    insert rows;
} catch (DmlException e) {
    System.debug(e.getDmlStatusCode(0));
}
System.debug(next(last) - last);
