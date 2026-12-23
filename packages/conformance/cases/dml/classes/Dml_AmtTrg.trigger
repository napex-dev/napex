// What an Opportunity's update triggers see of an Amount set by hand while it has line items (cases/dml/477).
trigger Dml_AmtTrg on Opportunity (before update, after update) {
    for (Opportunity o : Trigger.new) {
        if (o.Name != null && o.Name.startsWith('amt-')) {
            System.debug('OPP ' + Trigger.operationType + ' amount ' + Trigger.oldMap.get(o.Id).Amount + ' -> ' + o.Amount);
        }
    }
}
