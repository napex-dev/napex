trigger Sb_S88AccountTrg on Account (before insert, before update, after update, before delete, after delete) {
    for (Account a : Trigger.isDelete ? Trigger.old : Trigger.new) {
        if (a.Name == null || !a.Name.startsWith('Sbs88')) continue;
        String event = Trigger.operationType.name();
        if (Trigger.isInsert) {
            Sb_S88.seen.add(a.Name + ' of ' + Trigger.new.size() + ' number ' + a.Sb_Num__c);
            if (a.Name == 'Sbs88 throw') a.addError(String.valueOf(1 / 0));
            if (a.Name == 'Sbs88 acc add') a.addError('Sbs88 account trigger.');
        }
        if (Trigger.isDelete && a.Name == 'Sbs88 self') {
            Sb_S88.seen.add(event + ' ' + Sb_S88.updated(new Account(Id = a.Id, Site = event)));
        }
    }
}
