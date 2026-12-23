// A roll-up child of an Opportunity that is no line item (Sb_OppKid__c, rolled up by Sb_KidTotal__c): what its parent save does to an Opportunity.Amount set by hand, or left null, on an Opportunity with no line items.
// classes/Rlp_OppTrg prints the Amount of Trigger.old and Trigger.new while Rlp_Trace.enabled.
List<String> out = new List<String>();
for (Decimal hand : new List<Decimal>{ 500, null }) {
    Opportunity o = new Opportunity(Name = 'rlp kid ' + hand, StageName = 'Prospecting', CloseDate = Date.newInstance(2027, 1, 31), Amount = hand);
    insert o;
    Sb_OppKid__c k = new Sb_OppKid__c(Opportunity__c = o.Id, Amount__c = 10);
    Rlp_Trace.enabled = true;
    insert k;
    Rlp_Trace.enabled = false;
    Opportunity now = [SELECT Amount, Sb_KidTotal__c FROM Opportunity WHERE Id = :o.Id];
    out.add(hand + ' 1 insert: amount ' + now.Amount + ', kids ' + now.Sb_KidTotal__c);
    k.Amount__c = 25;
    Rlp_Trace.enabled = true;
    update k;
    Rlp_Trace.enabled = false;
    now = [SELECT Amount, Sb_KidTotal__c FROM Opportunity WHERE Id = :o.Id];
    out.add(hand + ' 2 update: amount ' + now.Amount + ', kids ' + now.Sb_KidTotal__c);
    Rlp_Trace.enabled = true;
    delete k;
    Rlp_Trace.enabled = false;
    now = [SELECT Amount, Sb_KidTotal__c FROM Opportunity WHERE Id = :o.Id];
    out.add(hand + ' 3 delete: amount ' + now.Amount + ', kids ' + now.Sb_KidTotal__c);
    Rlp_Trace.enabled = true;
    undelete k;
    Rlp_Trace.enabled = false;
    now = [SELECT Amount, Sb_KidTotal__c FROM Opportunity WHERE Id = :o.Id];
    out.add(hand + ' 4 undelete: amount ' + now.Amount + ', kids ' + now.Sb_KidTotal__c);
}
for (String s : out) System.debug(s);
