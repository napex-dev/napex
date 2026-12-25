trigger Sb_UndoAccountTrg on Account (before insert) {
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbuv')) continue;
        System.enqueueJob(new Sb_JobRefusal('queueable ' + r.Name));
        Sb_JobRefusal.later('future ' + r.Name);
    }
}
