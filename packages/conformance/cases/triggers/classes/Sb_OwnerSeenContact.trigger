trigger Sb_OwnerSeenContact on Contact (before insert, after insert) {
    // Logs only the contacts of case triggers/059, so other cases are not touched.
    for (Contact c : Trigger.new) {
        if (c.LastName == null || !c.LastName.startsWith('Sb_Owner')) continue;
        System.debug('trigger ' + (Trigger.isBefore ? 'before ' : 'after ') + c.LastName + ' owner is running user ' + (c.OwnerId == UserInfo.getUserId()));
    }
}
