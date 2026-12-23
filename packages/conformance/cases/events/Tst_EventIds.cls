@IsTest
private class Tst_EventIds {
    @IsTest
    static void idInsideTheTrigger() {
        Evt_Log.mode = 'ids';
        EventBus.publish(new List<Sb_Event__e>{ new Sb_Event__e(Note__c = 'a'), new Sb_Event__e(Note__c = 'b') });
        System.debug('before deliver ' + Evt_Log.seen.size());
        Test.getEventBus().deliver();
        for (String s : Evt_Log.seen) System.debug(s);
    }

    @IsTest
    static void idOnTheHeldEventAfterDelivery() {
        Sb_Event__e ev = new Sb_Event__e(Note__c = 'a');
        EventBus.publish(ev);
        Test.getEventBus().deliver();
        SObject s = ev;
        try { System.debug('Id ' + s.Id); } catch (Exception e) { System.debug('Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
        System.debug('replay ' + s.get('ReplayId'));
    }

    @IsTest
    static void idOfAnUnpublishedEventInATest() {
        SObject s = new Sb_Event__e(Note__c = 'a');
        try { System.debug('Id ' + s.Id); } catch (Exception e) { System.debug('Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
        try { System.debug('get Id ' + s.get('Id')); } catch (Exception e) { System.debug('get Id: ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
}
