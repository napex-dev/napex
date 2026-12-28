trigger Dml_MasterTrg on Sb_Child__c (before insert, before update) {
    Sb_Child__c row = Trigger.new[0];
    if (row.Kind__c == null || !row.Kind__c.startsWith('md-')) return;
    Id other = [SELECT Id FROM Sb_Parent__c WHERE Name = :(Trigger.isInsert ? 'md two' : 'md one') ORDER BY CreatedDate DESC LIMIT 1].Id;
    if (Trigger.isInsert) {
        row.Parent__c = other;
    } else if (row.Kind__c == 'md-dot') {
        row.Parent__c = other;
    } else if (row.Kind__c == 'md-put') {
        row.put('Parent__c', other);
    } else {
        try { row.Parent__c = other; System.debug('trigger dot ok'); } catch (Exception e) { System.debug('trigger dot ' + e.getMessage()); }
        try { row.put('Parent__c', other); System.debug('trigger put ok'); } catch (Exception e) { System.debug('trigger put ' + e.getMessage()); }
        try { row.Parent__c = Trigger.old[0].get('Parent__c') == null ? null : (Id) Trigger.old[0].get('Parent__c'); System.debug('trigger dot back ok'); } catch (Exception e) { System.debug('trigger dot back ' + e.getMessage()); }
        try { Sb_Child__c c = row.clone(); c.Parent__c = other; System.debug('trigger clone ok'); } catch (Exception e) { System.debug('trigger clone ' + e.getMessage()); }
        try { Sb_Child__c c = (Sb_Child__c) Trigger.old[0].clone(); c.Parent__c = other; System.debug('trigger old clone ok'); } catch (Exception e) { System.debug('trigger old clone ' + e.getMessage()); }
    }
}
