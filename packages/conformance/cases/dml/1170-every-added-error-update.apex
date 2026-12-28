// Every error a trigger adds to a record, on a partial and an all-or-none update (Dml_ErrorsTrg).
Dml_Errors.gated = true;
for (String timing : new List<String>{ 'before', 'after' }) {
    String gate = 'E418 ' + timing + ' update ';
    for (List<String> shapes : new List<List<String>>{ new List<String>{ 'fine', 'mixed', 'fields', 'records' }, new List<String>{ 'fine', 'fields', 'mixed' }, new List<String>{ 'records' } }) {
        for (Boolean allOrNone : new List<Boolean>{ false, true }) {
            if (!allOrNone && shapes.size() != 4) continue;
            List<Account> rows = new List<Account>();
            for (String shape : shapes) rows.add(new Account(Name = gate + shape));
            insert rows;
            for (Account a : rows) a.Description = 'changed';
            System.debug(timing + ' ' + shapes + ' allOrNone ' + allOrNone);
            if (!allOrNone) {
                List<Database.SaveResult> results = Database.update(rows, false);
                for (Integer i = 0; i < results.size(); i++) {
                    System.debug('row ' + i + ' success ' + results[i].isSuccess());
                    if (results[i].isSuccess()) continue;
                    System.debug('errors ' + results[i].getErrors().size());
                    for (Database.Error e : results[i].getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
                }
            } else {
                try {
                    update rows;
                    System.debug('no exception');
                } catch (DmlException d) {
                    System.debug(d.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
                    System.debug('numDml ' + d.getNumDml());
                    for (Integer i = 0; i < d.getNumDml(); i++) {
                        System.debug(d.getDmlIndex(i) + ' | ' + d.getDmlStatusCode(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
                    }
                }
            }
            for (Integer i = 0; i < rows.size(); i++) {
                System.debug('record ' + i + ' ' + rows[i].getErrors().size());
                for (Database.Error e : rows[i].getErrors()) System.debug(e.getMessage() + ' ' + e.getFields());
            }
        }
    }
}
