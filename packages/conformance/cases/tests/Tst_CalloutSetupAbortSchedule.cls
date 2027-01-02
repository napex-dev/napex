// A callout after a @TestSetup that saves and aborts the job it scheduled.
@IsTest
private class Tst_CalloutSetupAbortSchedule {
    class Ok implements HttpCalloutMock {
        public HttpResponse respond(HttpRequest req) {
            HttpResponse res = new HttpResponse();
            res.setStatusCode(200);
            return res;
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

    @TestSetup
    static void makeData() {
        insert new Account(Name = 'a');
        System.abortJob(System.schedule('Sb callout abort', '0 0 2 * * ?', new Sb_CalloutSetupSavingSchedule()));
    }

    @IsTest
    static void beforeStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        System.assert(false, 'R: ' + [SELECT COUNT() FROM Account] + ' ' + callout());
    }
}
