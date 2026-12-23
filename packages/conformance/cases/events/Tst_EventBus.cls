@IsTest
private class Tst_EventBus {
    class Job implements Queueable {
        public void execute(QueueableContext c) {
            EventBus.publish(new Sb_Event__e(Note__c = 'from job'));
        }
    }

    static Sb_Event__e event(String note) {
        return new Sb_Event__e(Note__c = note);
    }

    static String message(Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }

    static List<Integer> sizes() {
        List<Integer> out = new List<Integer>();
        for (String s : Evt_Log.seen) out.add(Integer.valueOf(s.substringBefore(' executing').substringAfter('size=')));
        return out;
    }

    @IsTest
    static void saveResultOfOneEvent() {
        Database.SaveResult r = EventBus.publish(event('a'));
        System.assertEquals(true, r.isSuccess());
        System.assertEquals('e00xx0000000001AAA', String.valueOf(r.getId()));
        System.assertEquals(1, r.getErrors().size());
        Database.Error err = r.getErrors()[0];
        System.assertEquals(StatusCode.OPERATION_ENQUEUED, err.getStatusCode());
        System.assertEquals(0, err.getFields().size());
        System.assertNotEquals(null, err.getMessage());
    }

    @IsTest
    static void saveResultsOfAList() {
        List<Database.SaveResult> rs = EventBus.publish(new List<Sb_Event__e>{ event('a'), event('b'), event('c') });
        System.assertEquals(3, rs.size());
        System.assertEquals('e00xx0000000001AAA', String.valueOf(rs[0].getId()));
        System.assertEquals('e00xx0000000002AAA', String.valueOf(rs[1].getId()));
        System.assertEquals('e00xx0000000003AAA', String.valueOf(rs[2].getId()));
        for (Database.SaveResult r : rs) System.assertEquals(true, r.isSuccess());
    }

    @IsTest
    static void resultIdsCountFromOneInEachCall() {
        EventBus.publish(new List<Sb_Event__e>{ event('a'), event('b') });
        Database.SaveResult r = EventBus.publish(event('c'));
        System.assertEquals('e00xx0000000001AAA', String.valueOf(r.getId()));
    }

    @IsTest
    static void emptyListPublishesNothing() {
        List<Database.SaveResult> rs = EventBus.publish(new List<Sb_Event__e>());
        System.assertEquals(0, rs.size());
        Test.getEventBus().deliver();
        System.assertEquals(0, Evt_Log.seen.size());
        System.assertEquals(0, Limits.getDmlStatements());
    }

    @IsTest
    static void nullEvent() {
        try {
            EventBus.publish((Sb_Event__e) null);
            System.assert(false, 'no exception');
        } catch (NullPointerException e) {
            System.assertEquals('System.NullPointerException: Attempt to de-reference a null object', message(e));
        }
        System.assertEquals(0, Limits.getDmlStatements());
    }

    @IsTest
    static void nullList() {
        try {
            EventBus.publish((List<Sb_Event__e>) null);
            System.assert(false, 'no exception');
        } catch (NullPointerException e) {
            System.assertEquals('System.NullPointerException: Attempt to de-reference a null object', message(e));
        }
    }

    @IsTest
    static void eventWithNoFields() {
        System.assertEquals(true, EventBus.publish(new Sb_Event__e()).isSuccess());
        Test.getEventBus().deliver();
        System.assertEquals('AFTER_INSERT size=1 executing=true after=true insert=true newMap=false old=true [null/null]', Evt_Log.seen[0]);
    }

    @IsTest
    static void publishCountsAsDml() {
        EventBus.publish(new List<Sb_Event__e>{ event('a'), event('b'), event('c') });
        System.assertEquals(1, Limits.getDmlStatements());
        System.assertEquals(3, Limits.getDmlRows());
        EventBus.publish(event('d'));
        System.assertEquals(2, Limits.getDmlStatements());
        System.assertEquals(4, Limits.getDmlRows());
    }

    @IsTest
    static void dmlStatementLimit() {
        // The LimitException cannot be caught: the test fails with it.
        for (Integer i = 0; i < 151; i++) EventBus.publish(event('n'));
    }

    @IsTest
    static void notDeliveredUntilDeliver() {
        EventBus.publish(event('a'));
        System.assertEquals(0, Evt_Log.seen.size());
    }

    @IsTest
    static void deliverRunsTheTriggerOnce() {
        EventBus.publish(new Sb_Event__e(Note__c = 'a', Count__c = 1));
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
        System.assertEquals('AFTER_INSERT size=1 executing=true after=true insert=true newMap=false old=true [a/1.0]', Evt_Log.seen[0]);
        System.assertEquals(false, Trigger.isExecuting);
    }

    @IsTest
    static void everythingPublishedSoFarIsOneTriggerEvent() {
        EventBus.publish(event('x'));
        EventBus.publish(new List<Sb_Event__e>{ event('y'), event('z') });
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
        System.assertEquals('AFTER_INSERT size=3 executing=true after=true insert=true newMap=false old=true [x/null,y/null,z/null]', Evt_Log.seen[0]);
    }

    @IsTest
    static void deliverOnlyDeliversOnce() {
        EventBus.publish(event('x'));
        Test.getEventBus().deliver();
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
    }

    @IsTest
    static void deliverWithNothingPublished() {
        Test.getEventBus().deliver();
        System.assertEquals(0, Evt_Log.seen.size());
    }

    @IsTest
    static void eachDeliverIsATriggerEventOfItsOwn() {
        EventBus.publish(event('a'));
        Test.getEventBus().deliver();
        EventBus.publish(event('b'));
        Test.getEventBus().deliver();
        System.assertEquals(2, Evt_Log.seen.size());
        System.assert(Evt_Log.seen[0].endsWith('[a/null]'), Evt_Log.seen[0]);
        System.assert(Evt_Log.seen[1].endsWith('[b/null]'), Evt_Log.seen[1]);
    }

    @IsTest
    static void largeBatchIsOneTriggerEvent() {
        List<Sb_Event__e> es = new List<Sb_Event__e>();
        for (Integer i = 0; i < 250; i++) es.add(event('n' + i));
        EventBus.publish(es);
        Test.getEventBus().deliver();
        System.assertEquals(new List<Integer>{ 250 }, sizes());
    }

    @IsTest
    static void triggerSeesGeneratedFields() {
        Evt_Log.mode = 'fields';
        EventBus.publish(event('a'));
        EventBus.publish(new List<Sb_Event__e>{ event('b'), event('c') });
        Test.getEventBus().deliver();
        EventBus.publish(event('d'));
        Test.getEventBus().deliver();
        System.assertEquals(
            'AFTER_INSERT size=3 executing=true after=true insert=true newMap=false old=true [a/null,b/null,c/null]',
            Evt_Log.seen[0]
        );
        System.assertEquals(
            'events=(1:true:true:true, 2:true:true:true, 3:true:true:true) newMapSize=3 keys={e00xx0000000001AAA, e00xx0000000002AAA, e00xx0000000003AAA}',
            Evt_Log.seen[1]
        );
        System.assertEquals('events=(4:true:true:true) newMapSize=1 keys={e00xx0000000004AAA}', Evt_Log.seen[3]);
    }

    @IsTest
    static void stopTestDeliversEverythingPublished() {
        EventBus.publish(event('a'));
        Test.startTest();
        EventBus.publish(event('b'));
        System.assertEquals(0, Evt_Log.seen.size());
        Test.stopTest();
        System.assertEquals(1, Evt_Log.seen.size());
        System.assertEquals('AFTER_INSERT size=2 executing=true after=true insert=true newMap=false old=true [a/null,b/null]', Evt_Log.seen[0]);
    }

    @IsTest
    static void stopTestDeliversOnlyWhatDeliverDidNot() {
        Test.startTest();
        EventBus.publish(event('a'));
        Test.getEventBus().deliver();
        EventBus.publish(event('b'));
        Test.stopTest();
        System.assertEquals(2, Evt_Log.seen.size());
        System.assert(Evt_Log.seen[0].endsWith('[a/null]'), Evt_Log.seen[0]);
        System.assert(Evt_Log.seen[1].endsWith('[b/null]'), Evt_Log.seen[1]);
    }

    @IsTest
    static void stopTestDeliversEventsOfQueuedJobs() {
        Test.startTest();
        System.enqueueJob(new Job());
        Test.stopTest();
        System.assertEquals(1, Evt_Log.seen.size());
        System.assert(Evt_Log.seen[0].endsWith('[from job/null]'), Evt_Log.seen[0]);
    }

    @IsTest
    static void deliverAfterStopTest() {
        Test.startTest();
        Test.stopTest();
        EventBus.publish(event('a'));
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
    }

    @IsTest
    static void eventsPublishedInATriggerWaitForTheNextDelivery() {
        Evt_Log.mode = 'republish';
        EventBus.publish(new Sb_Event__e(Note__c = 'first', Count__c = 0));
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
        Test.getEventBus().deliver();
        System.assertEquals(2, Evt_Log.seen.size());
        System.assert(Evt_Log.seen[1].endsWith('[again1/1.0]'), Evt_Log.seen[1]);
        Test.getEventBus().deliver();
        System.assertEquals(3, Evt_Log.seen.size());
        System.assert(Evt_Log.seen[2].endsWith('[again2/2.0]'), Evt_Log.seen[2]);
        Test.getEventBus().deliver();
        System.assertEquals(3, Evt_Log.seen.size());
        System.assertEquals(3, Evt_Log.runs);
    }

    @IsTest
    static void eventsPublishedInATriggerAreNotDeliveredAtStopTestAgain() {
        Evt_Log.mode = 'republish';
        EventBus.publish(new Sb_Event__e(Note__c = 'first', Count__c = 0));
        Test.startTest();
        Test.stopTest();
        System.assertEquals(1, Evt_Log.seen.size());
    }

    @IsTest
    static void aTriggerExceptionIsNotRaisedToTheTest() {
        Evt_Log.mode = 'throw';
        EventBus.publish(event('a'));
        Test.getEventBus().deliver();
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.runs);
    }

    @IsTest
    static void aTriggerMayDoDml() {
        Evt_Log.mode = 'dml';
        EventBus.publish(event('a'));
        System.assertEquals(0, [SELECT COUNT() FROM Sb_Trig__c WHERE Code__c = 'from event']);
        Test.getEventBus().deliver();
        System.assertEquals(1, [SELECT COUNT() FROM Sb_Trig__c WHERE Code__c = 'from event']);
    }

    @IsTest
    static void rollbackDoesNotUnpublish() {
        Savepoint sp = Database.setSavepoint();
        EventBus.publish(event('a'));
        Database.rollback(sp);
        Test.getEventBus().deliver();
        System.assertEquals(1, Evt_Log.seen.size());
    }
}
