// Plan probe of an OpportunityLineItemSchedule (cases/products/001): a default schedule runs no trigger, so this prints nothing when the platform makes one.
trigger Prd_OlisTrg on OpportunityLineItemSchedule (before insert, after insert) {
    if (Prd_Trace.enabled) {
        for (OpportunityLineItemSchedule s : Trigger.new) System.debug('OLIS ' + Trigger.operationType + ' ' + s.Type);
    }
}
