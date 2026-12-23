@IsTest
private class Tst_LimitsMore {
    static Integer asyncAggregate;
    static Integer asyncLocatorRows;
    static Integer asyncLocatorLimit;

    public class Job implements Queueable {
        public void execute(QueueableContext qc) {
            asyncAggregate = Limits.getLimitAggregateQueries();
            asyncLocatorLimit = Limits.getLimitQueryLocatorRows();
            Database.getQueryLocator('SELECT Id FROM Account');
            asyncLocatorRows = Limits.getQueryLocatorRows();
            System.debug('async aggregate=' + asyncAggregate + ' locatorLimit=' + asyncLocatorLimit + ' locatorRows=' + asyncLocatorRows);
        }
    }

    @IsTest
    static void inATest() {
        insert new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
        System.assertEquals(300, Limits.getLimitAggregateQueries(), 'limit');
        System.assertEquals(0, Limits.getQueryLocatorRows(), 'rows before');
        Database.getQueryLocator('SELECT Id FROM Account');
        System.assertEquals(2, Limits.getQueryLocatorRows(), 'rows after');
        System.assertEquals(10000, Limits.getLimitQueryLocatorRows(), 'row limit');
    }

    @IsTest
    static void afterStartTest() {
        insert new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') };
        Database.getQueryLocator('SELECT Id FROM Account');
        System.assertEquals(2, Limits.getQueryLocatorRows(), 'before');
        Test.startTest();
        System.assertEquals(300, Limits.getLimitAggregateQueries(), 'limit in start');
        System.assertEquals(0, Limits.getQueryLocatorRows(), 'rows in start');
        Database.getQueryLocator('SELECT Id FROM Account');
        System.assertEquals(2, Limits.getQueryLocatorRows(), 'rows after in start');
        Test.stopTest();
        System.assertEquals(2, Limits.getQueryLocatorRows(), 'rows after stop');
    }

    @IsTest
    static void inAsyncJob() {
        insert new Account(Name = 'a');
        Test.startTest();
        System.enqueueJob(new Job());
        Test.stopTest();
        System.assertEquals(600, asyncAggregate, 'async aggregate');
        System.assertEquals(10000, asyncLocatorLimit, 'async locator limit');
        System.assertEquals(1, asyncLocatorRows, 'async locator rows');
    }
}
