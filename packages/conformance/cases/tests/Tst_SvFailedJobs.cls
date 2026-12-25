// What is left of a job that fails at Test.stopTest, and of the jobs and events queued with it. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvFailedJobs {
    static List<String> log = new List<String>();

    class Boom implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Account(Name = 'Sbfj failed');
            System.enqueueJob(new Ok('child'));
            EventBus.publish(new Sb_Event__e(Note__c = 'sbsv ok'));
            Integer x = 1 / 0;
        }
    }

    class Ok implements Queueable {
        String name;
        Ok(String name) { this.name = name; }
        public void execute(QueueableContext ctx) {
            log.add('ran ' + name);
            insert new Account(Name = 'Sbfj ' + name);
        }
    }

    @future
    static void later() {
        insert new Account(Name = 'Sbfj future');
        Integer x = 1 / 0;
    }

    static String stop() {
        try {
            Test.stopTest();
            return 'stopped';
        } catch (Exception e) {
            return 'caught ' + e.getTypeName() + ' ' + e.getMessage();
        }
    }

    static String state() {
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbfj%' OR Name LIKE 'Sbsv%' ORDER BY Name]) names.add(a.Name);
        List<String> jobs = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status, NumberOfErrors, JobItemsProcessed, TotalJobItems FROM AsyncApexJob ORDER BY JobType, Status]) {
            jobs.add(j.JobType + ' ' + j.Status + ' ' + j.NumberOfErrors + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems);
        }
        return 'rows [' + String.join(names, ',') + '] log [' + String.join(log, ',') + '] jobs [' + String.join(jobs, ',') + '] queueables=' + Limits.getQueueableJobs() + ' dml=' + Limits.getDmlStatements();
    }

    @IsTest
    static void queueable() {
        Test.startTest();
        System.enqueueJob(new Boom());
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void laterJobAndEvent() {
        Test.startTest();
        System.enqueueJob(new Boom());
        System.enqueueJob(new Ok('second'));
        EventBus.publish(new Sb_Event__e(Note__c = 'sbsv test'));
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void uncaughtWithALaterJob() {
        Test.startTest();
        System.enqueueJob(new Boom());
        System.enqueueJob(new Ok('second'));
        Test.stopTest();
    }

    @IsTest
    static void future() {
        Test.startTest();
        later();
        System.enqueueJob(new Ok('second'));
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void batchExecute() {
        insert new Account(Name = 'Sbfj scope');
        Test.startTest();
        Database.executeBatch(new Sb_SvBatch('execute'));
        System.enqueueJob(new Ok('second'));
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void batchFinish() {
        insert new Account(Name = 'Sbfj scope');
        Test.startTest();
        Database.executeBatch(new Sb_SvBatch('finish'));
        Assert.fail(stop() + ' | ' + state());
    }

    class Alone implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Account(Name = 'Sbfj alone');
            Integer x = 1 / 0;
        }
    }

    @IsTest
    static void queueableAlone() {
        Test.startTest();
        System.enqueueJob(new Alone());
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void futureAlone() {
        insert new Account(Name = 'Sbfj own');
        Test.startTest();
        later();
        Assert.fail(stop() + ' | ' + state());
    }

    @IsTest
    static void twoFailingJobsCaught() {
        Test.startTest();
        System.enqueueJob(new Alone());
        System.enqueueJob(new Alone());
        stop();
    }
}
