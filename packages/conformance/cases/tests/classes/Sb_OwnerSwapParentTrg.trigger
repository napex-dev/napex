trigger Sb_OwnerSwapParentTrg on Sb_Parent__c (before insert, before update) {
    Sb_OwnerSwap.run(Trigger.new);
}
