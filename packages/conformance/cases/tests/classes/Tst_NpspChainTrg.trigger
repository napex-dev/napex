trigger Tst_NpspChainTrg on Sb_Nest__c (after insert, after update) {
    for (Sb_Nest__c n : Trigger.new) {
        if (n.Name != null && n.Name.startsWith('Sb_Chain')) {
            Tst_NpspChainHandler.run(Trigger.new);
            break;
        }
    }
}
