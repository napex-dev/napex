// A merge that a trigger of one of its events refuses, by addError or by throwing: the errors, and what of the merge stays (the loser, its contact, the master).
List<String> steps = new List<String>{ 'add before delete', 'add after delete', 'add before update', 'add after update', 'throw before delete', 'throw after delete', 'throw before update', 'throw after update' };
Integer n = 0;
for (String step : steps) {
    n++;
    Account master = new Account(Name = 'sbg909 m' + n, Phone = '111');
    Account loser = new Account(Name = 'sbg909 l' + n);
    insert new List<Account>{ master, loser };
    Contact kid = new Contact(LastName = 'sbg909 k' + n, AccountId = loser.Id);
    insert kid;
    master.Phone = '999';
    System.debug('--- ' + step);
    Dml_Guard.refuse = step;
    try {
        merge master loser;
        System.debug('merged');
    } catch (DmlException e) {
        System.debug(e.getNumDml() + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlIndex(0) + ' id ' + (e.getDmlId(0) == master.Id ? 'master' : e.getDmlId(0) == loser.Id ? 'loser' : e.getDmlId(0)) + ' fields ' + e.getDmlFieldNames(0));
        System.debug(e.getMessage().replace(master.Id, '<master>').replace(loser.Id, '<loser>'));
    }
    Dml_Guard.refuse = null;
    Account after = [SELECT IsDeleted, MasterRecordId, Phone FROM Account WHERE Id = :loser.Id ALL ROWS];
    System.debug('loser deleted ' + after.IsDeleted + ' master set ' + (after.MasterRecordId != null) + ', contact on loser ' + ([SELECT AccountId FROM Contact WHERE Id = :kid.Id].AccountId == loser.Id) + ', master phone ' + [SELECT Phone FROM Account WHERE Id = :master.Id].Phone);
}
System.debug('--- not all or none');
for (String step : new List<String>{ 'add before delete', 'add after update', 'throw after delete' }) {
    n++;
    Account master = new Account(Name = 'sbg909 m' + n);
    Account one = new Account(Name = 'sbg909 a' + n);
    Account two = new Account(Name = 'sbg909 b' + n);
    insert new List<Account>{ master, one, two };
    Dml_Guard.refuse = step;
    Dml_Guard.only = step.endsWith('delete') ? one.Id : master.Id;
    try {
        Database.MergeResult r = Database.merge(master, new List<Account>{ one, two }, false)[0];
        System.debug(step + ' success ' + r.isSuccess() + ' id ' + (r.getId() == master.Id) + ' merged ' + r.getMergedRecordIds() + ' related ' + r.getUpdatedRelatedIds());
        for (Database.Error error : r.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage().replace(master.Id, '<master>').replace(one.Id, '<one>') + ' ' + error.getFields());
    } catch (Exception e) {
        System.debug(step + ' ' + e.getTypeName() + ' ' + e.getMessage().replace(master.Id, '<master>').replace(one.Id, '<one>'));
    }
    Dml_Guard.refuse = null;
    Dml_Guard.only = null;
    System.debug('live losers ' + [SELECT COUNT() FROM Account WHERE Id IN :new List<Id>{ one.Id, two.Id }]);
}
System.debug('--- save checks on the master');
Account master = new Account(Name = 'sbg909 check');
Account loser = new Account(Name = 'sbg909 check loser');
insert new List<Account>{ master, loser };
master.Name = null;
try { merge master loser; System.debug('null name merged'); } catch (DmlException e) { System.debug(e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0) + ' ' + e.getDmlFieldNames(0)); }
System.debug('loser live ' + [SELECT COUNT() FROM Account WHERE Id = :loser.Id]);
master.Name = 'x'.repeat(300);
try { merge master loser; System.debug('long name merged'); } catch (DmlException e) { System.debug(e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0) + ' ' + e.getDmlFieldNames(0)); }
System.debug('loser live ' + [SELECT COUNT() FROM Account WHERE Id = :loser.Id]);
Database.MergeResult own = Database.merge(master, new List<Account>{ master }, false)[0];
System.debug('refused before the save: merged ' + own.getMergedRecordIds() + ' related ' + own.getUpdatedRelatedIds());
