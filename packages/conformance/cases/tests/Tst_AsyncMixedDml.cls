// Observations are reported through Assert.fail so the recording carries them in the method's message.
// An async job is a transaction of its own: setup and data objects mix in the job and in the test that enqueued it.
@IsTest
private class Tst_AsyncMixedDml {
    static List<String> log = new List<String>();

    class DataJob implements Queueable {
        public void execute(QueueableContext ctx) {
            try { insert new Account(Name = 'in job'); log.add('job account ok'); }
            catch (Exception e) { log.add('job account ' + e.getMessage()); }
        }
    }

    class SetupJob implements Queueable {
        public void execute(QueueableContext ctx) {
            try { insert new UserRole(Name = 'in job'); log.add('job role ok'); }
            catch (Exception e) { log.add('job role ' + e.getMessage()); }
        }
    }

    @IsTest
    static void dataJobAfterSetupDml() {
        insert new UserRole(Name = 'before the job');
        Test.startTest();
        System.enqueueJob(new DataJob());
        Test.stopTest();
        Assert.fail(String.join(log, ' | '));
    }

    @IsTest
    static void setupJobAfterDataDml() {
        insert new Account(Name = 'before the job');
        Test.startTest();
        System.enqueueJob(new SetupJob());
        Test.stopTest();
        Assert.fail(String.join(log, ' | '));
    }

    @IsTest
    static void testDmlAfterAJobThatDidDataDml() {
        Test.startTest();
        System.enqueueJob(new DataJob());
        Test.stopTest();
        String after;
        try { insert new UserRole(Name = 'after the job'); after = 'role ok'; }
        catch (Exception e) { after = 'role ' + e.getMessage(); }
        Assert.fail(String.join(log, ' | ') + ' | ' + after);
    }
}
