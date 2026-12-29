trigger Sb_OwnerSwapLeadTrg on Lead (before insert, before update) {
    Sb_OwnerSwap.run(Trigger.new);
}
