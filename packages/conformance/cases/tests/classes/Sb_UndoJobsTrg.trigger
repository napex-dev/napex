trigger Sb_UndoJobsTrg on Sb_Formula__c (before insert) {
    for (Sb_Formula__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbja')) continue;
        if (r.Name.contains(' batch ')) Database.executeBatch(new Sb_UndoBatch(r.Name));
        if (r.Name.contains(' sched ')) System.schedule('Sbja job', '0 0 1 * * ?', new Sb_UndoSched(r.Name));
        if (r.Name.contains(' own ')) System.schedule(r.Name, '0 0 1 * * ?', new Sb_UndoSched(r.Name));
        if (r.Name.contains(' abort ')) System.abortJob(Sb_UndoSched.toAbort);
        if (r.Name.endsWith('bad')) r.addError('refused');
    }
}
