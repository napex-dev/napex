EventBus.publish(new Sb_Event__e(Note__c = 'later', Count__c = 1));
System.debug([SELECT COUNT() FROM Sb_Trig__c WHERE Note__c = 'later']);
System.debug(Limits.getDmlStatements());
System.debug(Limits.getDmlRows());
System.debug(Limits.getPublishImmediateDml());
