// Can a queueable hold an UndeleteResult, alone or in a collection, typed or not.
Account gone = new Account(Name = 'Sb_Und held');
insert gone;
delete gone;
Database.UndeleteResult restored = Database.undelete(gone, false);
List<Object> held = new List<Object>{
    restored,
    new List<Object>{ restored },
    new Map<String, Object>{ 'result' => restored },
    new Set<Object>{ restored },
    new List<Database.UndeleteResult>{ restored },
    new List<Database.UndeleteResult>(),
    new Map<String, Database.UndeleteResult>(),
    new Map<String, Database.UndeleteResult>{ 'result' => restored },
    new Set<Database.UndeleteResult>(),
    new Set<Database.UndeleteResult>{ restored }
};
for (Object value : held) {
    try {
        System.enqueueJob(new Sb_CopyHolder(value));
        System.debug('accepted');
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' ' + e.getMessage());
    }
    System.debug(Limits.getQueueableJobs() + ' ' + Limits.getAsyncCalls());
}
delete gone;
