trigger Dml_BatchChildTrg on Sb_Child__c (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    Dml_Batch.run('Kind__c');
}
