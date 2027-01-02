trigger Dml_BatchParentTrg on Sb_Parent__c (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    Dml_Batch.run('Name');
}
