trigger Sb_OwnerSwapAccountTrg on Account (before insert, before update) {
    Sb_OwnerSwap.run(Trigger.new);
}
