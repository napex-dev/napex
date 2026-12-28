// A trigger's record error added before its field errors, on insert, update and delete (Dml_ErrorsTrg).
Dml_Errors.gated = true;
for (String op : new List<String>{ 'insert', 'update', 'delete' }) {
    for (String timing : new List<String>{ 'before', 'after' }) {
        for (Boolean allOrNone : new List<Boolean>{ false, true }) {
            List<Account> rows = new List<Account>{ new Account(Name = 'E418 ' + timing + ' ' + op + ' recordfirst') };
            if (op != 'insert') insert rows;
            System.debug(timing + ' ' + op + ' allOrNone ' + allOrNone);
            if (!allOrNone) {
                List<Database.Error> errors;
                if (op == 'insert') errors = Database.insert(rows, false)[0].getErrors();
                else if (op == 'update') errors = Database.update(rows, false)[0].getErrors();
                else errors = Database.delete(rows, false)[0].getErrors();
                for (Database.Error e : errors) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
            } else {
                try {
                    if (op == 'insert') insert rows;
                    else if (op == 'update') update rows;
                    else delete rows;
                    System.debug('no exception');
                } catch (DmlException d) {
                    System.debug(d.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
                    System.debug(d.getNumDml() + ' | ' + d.getDmlMessage(0) + ' | ' + d.getDmlFieldNames(0));
                }
            }
            System.debug('record ' + rows[0].getErrors().size());
            for (Database.Error e : rows[0].getErrors()) System.debug(e.getMessage() + ' ' + e.getFields());
        }
    }
}
