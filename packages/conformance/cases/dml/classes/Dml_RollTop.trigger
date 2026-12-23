trigger Dml_RollTop on Sb_RollTop__c (before insert, after insert, before update, after update, before delete, after delete) {
    Dml_RollTrace.top();
}
