Database.SaveResult r = EventBus.publish(new Sb_Event__e(Note__c = 'smoke', Count__c = 1));
System.debug(r.isSuccess());
System.debug(r.getErrors().size());
