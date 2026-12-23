trigger Sb_FormulaProbe on Sb_Formula__c (before insert, after insert, before update, after update) {
    // Logs only the records of the formula-in-trigger case (Note__c starting with probe), so no other case sees it (cases/triggers/058).
    for (Sb_Formula__c f : Trigger.new) {
        if (f.Note__c == null || !f.Note__c.startsWith('probe')) continue;
        System.debug('formula in ' + Trigger.operationType + ': Reversed [' + f.Reversed__c + '] HasNote [' + f.HasNote__c + '] ParentScore [' + f.ParentScore__c + '] Label [' + f.Label__c + ']');
        if (Trigger.isUpdate) {
            Sb_Formula__c o = Trigger.oldMap.get(f.Id);
            System.debug('  old: Reversed [' + o.Reversed__c + '] ParentScore [' + o.ParentScore__c + '] Label [' + o.Label__c + ']');
        }
    }
}
