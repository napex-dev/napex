// Plan probe of an OpportunityLineItem (cases/products/001): what its triggers see of the fields the platform fills.
trigger Prd_OliTrg on OpportunityLineItem (before insert, after insert) {
    if (Prd_Trace.enabled) {
        for (OpportunityLineItem l : Trigger.new) System.debug('OLI ' + Trigger.operationType + ' quantity=' + l.Quantity + ' unit=' + l.UnitPrice + ' total=' + l.TotalPrice + ' id=' + (l.Id != null));
    }
}
