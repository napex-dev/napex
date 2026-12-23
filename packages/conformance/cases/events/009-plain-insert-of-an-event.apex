// A platform event saved with the insert statement instead of EventBus.publish.
Sb_Event__e one = new Sb_Event__e(Note__c = 'plain', Count__c = 1);
insert one;
System.debug('1 inserted');
