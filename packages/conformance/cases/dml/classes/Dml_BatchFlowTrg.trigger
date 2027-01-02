trigger Dml_BatchFlowTrg on Sb_Flow__c (before update, after update, before delete, after delete, after undelete) {
    Dml_Batch.run('Name');
}
