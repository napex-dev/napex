trigger Dml_BatchFlowedTrg on Sb_Flowed__c (before update, after update, before delete, after delete, after undelete) {
    Dml_Batch.run('Name');
}
