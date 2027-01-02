// A callout that a publish callback makes at Test.stopTest, after the DML of the test or of the jobs that ran first.
@IsTest
private class Tst_PublishCallbackCallout {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
        }
    }

    class Saves implements Queueable {
        public void execute(QueueableContext context) {
            insert new Account(Name = 'q');
        }
    }

    class Idle implements Queueable {
        public void execute(QueueableContext context) {
        }
    }

    static String callout() {
        try {
            new Http().send(new HttpRequest());
            return 'sent';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    static String seen = 'never ran';

    class Calls implements EventBus.EventPublishSuccessCallback {
        public void onSuccess(EventBus.SuccessResult result) {
            seen = callout() + ' count ' + Limits.getCallouts();
        }
    }

    @IsTest
    static void alone() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void insertBeforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Test.startTest();
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void insertInside() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        insert new Account(Name = 'a');
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void savingJob() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        System.enqueueJob(new Saves());
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void idleJob() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        System.enqueueJob(new Idle());
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void insertAndIdleJob() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        insert new Account(Name = 'a');
        System.enqueueJob(new Idle());
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }

    @IsTest
    static void savepointInside() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        EventBus.publishWithAccessLevel(new Sb_Event2__e(Note__c = 'a'), new Calls(), AccessLevel.SYSTEM_MODE);
        Test.stopTest();
        System.assert(false, 'R: ' + seen + ' then ' + callout());
    }
}
