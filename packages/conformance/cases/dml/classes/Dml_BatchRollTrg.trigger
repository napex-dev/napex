trigger Dml_BatchRollTrg on Sb_Roll__c (before insert, after insert, before update, after update, before delete, after delete) {
    Dml_Batch.run('Note__c');
}
