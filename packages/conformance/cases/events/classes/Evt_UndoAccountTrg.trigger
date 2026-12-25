trigger Evt_UndoAccountTrg on Account (before insert, after insert) {
    // Gated: only the case's own records.
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbev')) continue;
        if (Trigger.isAfter) {
            if (r.Name.endsWith('late')) {
                Evt_Undo.publish(r.Name);
                r.addError('refused late');
            }
            continue;
        }
        if (r.Name.endsWith('late')) continue;
        if (r.Name.startsWith('Sbev work')) {
            Integer users = [SELECT COUNT() FROM User];
            List<Profile> profiles = [SELECT Id FROM Profile LIMIT 2];
            List<List<SObject>> found = [FIND 'Sbevnothing' RETURNING Account(Id)];
            insert as system new Contact(LastName = 'plain worker');
        }
        if (r.Name.endsWith('rolled')) {
            Savepoint sp = Database.setSavepoint();
            Evt_Undo.publish(r.Name);
            Database.rollback(sp);
            continue;
        }
        if (r.Name.endsWith('outer')) {
            Evt_Undo.publish(r.Name);
            Database.insert(new Account(Name = 'Sbev inner bad'), false);
            continue;
        }
        Evt_Undo.publish(r.Name);
        if (r.Name.endsWith('bad')) r.addError('refused');
        if (r.Name.endsWith('boom')) throw new NullPointerException();
    }
}
