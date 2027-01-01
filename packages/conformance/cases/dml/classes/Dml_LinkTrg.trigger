// Gated on the case's own records (cases dml/1227).
trigger Dml_LinkTrg on Sb_Link__c (before insert, before update, after insert, after update) {
    for (Sb_Link__c l : Trigger.new) {
        if (l.Note__c == null || !l.Note__c.startsWith('sblink')) continue;
        System.debug(Trigger.operationType + ' need ' + (l.Need__c != null) + ' ' + (l.Need__r == null ? 'null' : l.Need__r.Ext__c + ' ' + (l.Need__r.Id != null)) + ' maybe ' + (l.Maybe__c != null) + ' ' + (l.Maybe__r == null ? 'null' : l.Maybe__r.Ext__c + ' ' + (l.Maybe__r.Id != null)));
        if (!Trigger.isBefore) continue;
        if (l.Note__c == 'sblink parent') l.Maybe__r = new Sb_Keyed__c(Ext__c = 'A');
        if (l.Note__c == 'sblink need') l.Need__r = new Sb_Keyed__c(Ext__c = 'A');
        if (l.Note__c == 'sblink id') l.Maybe__c = [SELECT Id FROM Sb_Keyed__c WHERE Ext__c = 'C'].Id;
    }
}
