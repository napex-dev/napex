trigger Trg_Probe on Sb_Trig__c (before insert, after insert, before update, after update, before delete, after delete, after undelete) {
    if (Trg_Handler.mode == 'body') System.debug('body ' + Trigger.operationType + ' ' + Trigger.size + ' ' + Trigger.isExecuting);
    Trg_Handler.run();
}
