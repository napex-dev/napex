trigger Dml_ErrorsTrg on Account (before insert, before update, before delete, after insert, after update, after delete, after undelete) {
    if (Dml_Errors.gated != true) return;
    String phase = (Trigger.isBefore ? 'before ' : 'after ') + (Trigger.isInsert ? 'insert' : Trigger.isUpdate ? 'update' : Trigger.isDelete ? 'delete' : 'undelete');
    String gate = 'E418 ' + phase + ' ';
    for (Account a : Trigger.isDelete ? Trigger.old : Trigger.new) {
        if (a.Name == null || !a.Name.startsWith(gate)) continue;
        String shape = a.Name.removeStart(gate);
        if (shape == 'mixed') {
            a.Website.addError('m1 website');
            a.Phone.addError('m9 phone first');
            a.addError('m5 record b');
            a.addError(Account.Site, 'm3 site');
            a.AccountNumber.addError('m7 number');
            a.Fax.addError('m2 fax');
            a.addError('m4 record a');
            a.Phone.addError('m6 phone second');
        } else if (shape == 'fields') {
            a.Website.addError('f9 website');
            a.Phone.addError('f5 phone first');
            a.AccountNumber.addError('f7 number');
            a.Phone.addError('f1 phone second');
        } else if (shape == 'records') {
            a.addError('r9 first');
            a.addError('r1 second');
            a.addError('r9 first');
        } else if (shape == 'recordfirst') {
            a.addError('x1 record');
            a.Phone.addError('x2 phone');
            a.Fax.addError('x3 fax');
        }
        System.debug(phase + ' ' + shape + ' held ' + a.getErrors().size());
        for (Database.Error e : a.getErrors()) System.debug('held ' + e.getMessage() + ' ' + e.getFields());
    }
}
