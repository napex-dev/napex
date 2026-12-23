trigger Sb_StateSeen on Sb_Parent__c (before insert, after insert) {
    // Logs only the parents of case triggers/060, so other cases are not touched.
    for (Sb_Parent__c p : Trigger.new) {
        if (p.Name == null || !p.Name.startsWith('Sb State')) continue;
        System.debug('trigger ' + (Trigger.isBefore ? 'before ' : 'after ') + p.Name + ' state ' + p.State__c + ' tier ' + p.Tier__c + ' level ' + p.Level__c + ' opened today ' + (p.Opened__c == Date.valueOf(Datetime.now().format('yyyy-MM-dd', [SELECT TimeZoneSidKey FROM Organization].TimeZoneSidKey)))); // Today() is the day in the org's time zone (soql/072).
    }
}
