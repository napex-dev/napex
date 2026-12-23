// An Account trigger for the person-account cases: one debug line per event, with the names it sees and whether each row is a person account.
trigger Per_AccTrg on Account (before insert, after insert) {
    if (Per_Trace.enabled) {
        List<String> out = new List<String>();
        for (Account a : Trigger.new) {
            out.add('name=' + a.Name + ' person=' + a.get('IsPersonAccount') + ' id=' + (a.Id != null) + ' contact=' + (a.get('PersonContactId') != null));
        }
        System.debug('ACC ' + Trigger.operationType + ' (' + String.join(out, ', ') + ')');
    }
}
