trigger Dml_CloseDateTrg on Opportunity (before insert, before update, after insert, after update) {
    for (Opportunity o : Trigger.new) {
        if (o.Name != null && o.Name.startsWith('Sb_CloseDate')) {
            System.debug((Trigger.isBefore ? 'before ' : 'after ') + o.Name + ' ' + Date.today().daysBetween(o.CloseDate));
        }
    }
}
