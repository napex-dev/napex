trigger Dml_Roll on Sb_Roll__c (before insert, after insert, before update, after update, before delete, after delete) {
    Dml_RollTrace.roll();
}
