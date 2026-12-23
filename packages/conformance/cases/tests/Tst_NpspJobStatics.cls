// What a job run by Test.stopTest sees of statics the test sets before and after enqueueing it, and what the test sees of the job's.
@IsTest
private class Tst_NpspJobStatics {
    static List<String> log = new List<String>();
    static Boolean flag = false;
    static String name = 'initial';
    static Set<String> seen = new Set<String>();

    class Look implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('job flag ' + flag + ' name ' + name + ' seen ' + seen);
            name = 'job';
            seen.add('job');
        }
    }

    static void report() {
        System.assert(false, 'R: ' + String.join(log, '|') + ' then flag ' + flag + ' name ' + name + ' seen ' + seen);
    }

    @IsTest
    static void changedAfterEnqueue() {
        flag = true;
        name = 'before enqueue';
        seen.add('before');
        Test.startTest();
        System.enqueueJob(new Look());
        flag = false;
        name = 'after enqueue';
        seen.add('after');
        Test.stopTest();
        report();
    }

    @IsTest
    static void clearedAfterEnqueue() {
        Test.startTest();
        flag = true;
        System.enqueueJob(new Look());
        flag = false;
        Test.stopTest();
        report();
    }

    @IsTest
    static void futureSeesStatics() {
        flag = true;
        name = 'before call';
        Test.startTest();
        later();
        flag = false;
        name = 'after call';
        Test.stopTest();
        report();
    }

    @future
    static void later() {
        log.add('future flag ' + flag + ' name ' + name);
    }

    @IsTest
    static void batchSeesStatics() {
        flag = true;
        name = 'before batch';
        insert new Account(Name = 'statics');
        Test.startTest();
        Database.executeBatch(new Tst_NpspJobStaticsBatch());
        Test.stopTest();
        System.assert(false, 'R: ' + Tst_NpspJobStaticsBatch.log + ' flag ' + flag);
    }
}
