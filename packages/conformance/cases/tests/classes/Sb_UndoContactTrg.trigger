trigger Sb_UndoContactTrg on Contact (before insert) {
    for (Contact r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbuv')) continue;
        System.enqueueJob(new Sb_JobRefusal('queueable ' + r.LastName));
        Sb_JobRefusal.later('future ' + r.LastName);
        if (r.LastName.endsWith('bad')) r.addError('refused');
    }
}
