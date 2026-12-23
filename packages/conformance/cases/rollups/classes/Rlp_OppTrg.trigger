// What an Opportunity's update triggers see of its Amount when the parent save of a roll-up child saves it (cases/rollups).
trigger Rlp_OppTrg on Opportunity (before update, after update) {
    if (Rlp_Trace.enabled) {
        for (Opportunity o : Trigger.new) {
            System.debug('OPP ' + Trigger.operationType + ' amount ' + Trigger.oldMap.get(o.Id).Amount + ' -> ' + o.Amount);
        }
    }
}
