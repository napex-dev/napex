trigger Dml_RollKid on Sb_RollKid__c (before insert, after insert, before update, after update, before delete, after delete) {
    Dml_RollTrace.kid();
}
