@IsTest
private class Tst_EventBusTwoTypes {
    /** Events of two types in one publish call: each type's triggers get their own events, in one trigger event per type (cases/events/classes Evt_Probe, Evt2_Probe). */
    @IsTest
    static void twoTypesPublishedTogetherAreDeliveredPerType() {
        Evt_Log.seen.clear();
        List<SObject> both = new List<SObject>{
            new Sb_Event__e(Note__c = 'a', Count__c = 1),
            new Sb_Event2__e(Note__c = 'x'),
            new Sb_Event__e(Note__c = 'b', Count__c = 2),
            new Sb_Event2__e(Note__c = 'y')
        };
        List<Database.SaveResult> results = EventBus.publish(both);
        System.assertEquals(4, results.size());
        for (Database.SaveResult r : results) System.assertEquals(true, r.isSuccess());
        List<String> ids = new List<String>();
        for (Database.SaveResult r : results) ids.add(String.valueOf(r.getId()));
        System.assertEquals('e00xx0000000001AAA,e01xx0000000001AAA,e00xx0000000001AAA,e01xx0000000001AAA', String.join(ids, ','));
        System.assertEquals(0, Evt_Log.seen.size());
        Test.getEventBus().deliver();
        List<String> sorted = new List<String>(Evt_Log.seen);
        sorted.sort();
        System.assertEquals(2, sorted.size(), String.join(sorted, ' | '));
        System.assert(sorted[0].startsWith('Event2 ') || sorted[1].startsWith('Event2 '), String.join(sorted, ' | '));
        for (String s : sorted) {
            if (s.startsWith('Event2 ')) System.assertEquals('Event2 AFTER_INSERT size=2 [x,y]', s);
            else System.assertEquals('AFTER_INSERT size=2 executing=true after=true insert=true newMap=false old=true [a/1.0,b/2.0]', s);
        }
    }
}
