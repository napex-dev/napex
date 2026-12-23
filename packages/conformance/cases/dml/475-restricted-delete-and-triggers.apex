// A delete the org refuses for a related case, against the delete triggers (Dml_NestAccountTrg): when they run, and whether a before delete trigger that removes the case lets the delete through.
List<Account> accounts = new List<Account>{ new Account(Name = 'rsd-held'), new Account(Name = 'rsd-freed'), new Account(Name = 'rsd-plain') };
insert accounts;
insert new List<Case>{ new Case(AccountId = accounts[0].Id), new Case(AccountId = accounts[1].Id) };
for (Database.DeleteResult r : Database.delete(accounts, false)) {
    System.debug(r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage().substringBefore(':') + ' ' + r.getErrors()[0].getFields()));
}
for (String line : Dml_NestLog.log) System.debug(line);
System.debug('left ' + [SELECT COUNT() FROM Account WHERE Id IN :accounts] + ' cases ' + [SELECT COUNT() FROM Case WHERE AccountId IN :accounts]);
