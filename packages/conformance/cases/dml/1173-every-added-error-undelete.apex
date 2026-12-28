// Every error an after undelete trigger adds to a record, on a partial and an all-or-none undelete (Dml_ErrorsTrg).
Dml_Errors.gated = true;
for (Boolean allOrNone : new List<Boolean>{ false, true }) {
    List<Account> rows = new List<Account>();
    for (String shape : new List<String>{ 'fine', 'mixed', 'recordfirst', 'records' }) rows.add(new Account(Name = 'E418 after undelete ' + shape));
    insert rows;
    delete rows;
    System.debug('allOrNone ' + allOrNone);
    if (!allOrNone) {
        for (Database.UndeleteResult r : Database.undelete(rows, false)) {
            System.debug('success ' + r.isSuccess());
            if (r.isSuccess()) continue;
            for (Database.Error e : r.getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
        }
    } else {
        try {
            undelete rows;
            System.debug('no exception');
        } catch (DmlException d) {
            System.debug(d.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
            System.debug('numDml ' + d.getNumDml());
            for (Integer i = 0; i < d.getNumDml(); i++) System.debug(d.getDmlIndex(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
        }
    }
    for (Account a : rows) {
        System.debug('record ' + a.getErrors().size());
        for (Database.Error e : a.getErrors()) System.debug(e.getMessage() + ' ' + e.getFields());
    }
}
