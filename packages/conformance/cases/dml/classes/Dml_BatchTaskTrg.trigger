trigger Dml_BatchTaskTrg on Task (before insert, after insert, before delete, after delete, after undelete) {
    Dml_Batch.run('Subject');
}
