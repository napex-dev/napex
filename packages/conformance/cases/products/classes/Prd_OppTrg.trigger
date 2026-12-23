// Plan probe of an OpportunityLineItem's effect on Opportunity.Amount (cases/products/001): what the Opportunity's triggers see when a line item moves its Amount.
trigger Prd_OppTrg on Opportunity (before insert, before update, after insert, after update) {
    if (Prd_Trace.enabled) {
        for (Opportunity o : Trigger.new) {
            String was = Trigger.isUpdate ? String.valueOf(Trigger.oldMap.get(o.Id).Amount) : '-';
            System.debug('OPP ' + Trigger.operationType + ' ' + o.Name + ' amount ' + was + ' -> ' + o.Amount);
        }
    }
}
