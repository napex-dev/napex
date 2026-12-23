@IsTest
private class Tst_ScheduleMore {
    static String out() {
        return 'R: ' + String.join(Sb_SchedMore.log, '|');
    }

    static void run(String mode) {
        insert new Account(Name = 'before');
        Test.startTest();
        System.schedule('Sb more', '0 0 0 * * ?', new Sb_SchedMore(mode));
        Test.stopTest();
    }

    @IsTest
    static void context() {
        run('context');
        System.assert(false, out() + ' outside=' + System.isScheduled());
    }

    @IsTest
    static void throwsUncaught() {
        run('throws');
        System.assert(false, out());
    }

    @IsTest
    static void throwsCaught() {
        try {
            run('throws');
        } catch (Exception e) {
            System.assert(false, out() + ' caught ' + e.getTypeName() + ' ' + e.getMessage());
        }
        System.assert(false, out() + ' not caught');
    }

    @IsTest
    static void throwsWithoutStopTest() {
        System.schedule('Sb more', '0 0 0 * * ?', new Sb_SchedMore('throws'));
    }

    @IsTest
    static void enqueues() {
        run('enqueues');
        System.assert(false, out());
    }

    @IsTest
    static void futures() {
        run('futures');
        System.assert(false, out());
    }

    @IsTest
    static void again() {
        run('again');
        System.assert(false, out() + ' triggers=' + [SELECT COUNT() FROM CronTrigger]);
    }

    @IsTest
    static void callout() {
        Test.setMock(HttpCalloutMock.class, new Sb_JobCallout.Ok());
        run('callout');
        System.assert(false, out());
    }

    @IsTest
    static void orderWithQueueable() {
        Test.startTest();
        System.enqueueJob(new Sb_SchedMore.Child());
        System.schedule('Sb more', '0 0 0 * * ?', new Sb_SchedMore('second'));
        System.enqueueJob(new Sb_SchedMore.Child());
        Test.stopTest();
        System.assert(false, out());
    }

    @IsTest
    static void abortedBeforeStopTest() {
        Test.startTest();
        Id id = System.schedule('Sb more', '0 0 0 * * ?', new Sb_SchedMore('aborted'));
        System.abortJob(id);
        Test.stopTest();
        System.assert(false, out() + ' end');
    }

    @IsTest
    static void copyOfTheInstance() {
        Sb_SchedMore job = new Sb_SchedMore('copy');
        Test.startTest();
        System.schedule('Sb more', '0 0 0 * * ?', job);
        job = null;
        Test.stopTest();
        System.assert(false, out());
    }
}
