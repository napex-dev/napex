// The order Test.stopTest runs jobs of different kinds in, and publishing before setup DML. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvAsyncOrder {
    static List<String> log = new List<String>();

    class Job implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('queueable');
        }
    }

    @future
    static void later() {
        insert new Account(Name = 'Sbor future');
    }

    @IsTest
    static void batchThenQueueable() {
        insert new Account(Name = 'Sbfj scope');
        Test.startTest();
        Database.executeBatch(new Sb_SvBatch('execute'));
        System.enqueueJob(new Job());
        try {
            Test.stopTest();
        } catch (Exception e) {
            log.add('caught');
        }
        Assert.fail(String.join(log, ','));
    }

    @IsTest
    static void batchThenFuture() {
        insert new Account(Name = 'Sbfj scope');
        Test.startTest();
        Database.executeBatch(new Sb_SvBatch('execute'));
        later();
        try {
            Test.stopTest();
        } catch (Exception e) {
            log.add('caught');
        }
        Assert.fail(String.join(log, ',') + ' future rows ' + [SELECT COUNT() FROM Account WHERE Name = 'Sbor future']);
    }

    @IsTest
    static void publishThenSetupDml() {
        EventBus.publish(new Sb_Event__e(Note__c = 'sbor'));
        String role = 'saved';
        try {
            insert new UserRole(Name = 'Sbor role', DeveloperName = 'Sbor_role');
        } catch (Exception e) {
            role = e.getMessage();
        }
        Assert.fail(role);
    }
}
