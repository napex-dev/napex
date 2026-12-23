trigger Sb_OwnerSeen on Account (before insert, after insert) {
    // Logs only the accounts of case triggers/059, so other cases are not touched.
    for (Account a : Trigger.new) {
        if (a.Name == null || !a.Name.startsWith('Sb_Owner')) continue;
        System.debug('trigger ' + (Trigger.isBefore ? 'before ' : 'after ') + a.Name + ' owner is running user ' + (a.OwnerId == UserInfo.getUserId()));
    }
}
