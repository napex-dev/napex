@IsTest
private class Tst_EventCreatedBy {
    private static User other() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator' LIMIT 1];
        return new User(Alias = 'evtrun', Email = 'evtrun@example.com', EmailEncodingKey = 'UTF-8', LastName = 'EvtRun', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', ProfileId = p.Id, TimeZoneSidKey = 'America/Los_Angeles', Username = 'evtrun' + System.currentTimeMillis() + '@example.com');
    }

    @IsTest
    static void createdByIsTheRunAsUser() {
        User u = other();
        insert u;
        Evt_Log.mode = 'createdBy';
        System.runAs(u) {
            EventBus.publish(new Sb_Event__e(Note__c = 'as other'));
        }
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.createdBy.size());
        System.assertEquals(u.Id, Evt_Log.createdBy[0], 'CreatedById of the event');
    }

    @IsTest
    static void createdByWithoutRunAs() {
        Evt_Log.mode = 'createdBy';
        EventBus.publish(new Sb_Event__e(Note__c = 'as me'));
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.createdBy.size());
        System.assertEquals(UserInfo.getUserId(), Evt_Log.createdBy[0], 'CreatedById of the event');
    }
}
