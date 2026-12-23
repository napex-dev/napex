@IsTest
private class Tst_BatchErrorEvent {
    static List<Account> events() {
        return [SELECT Name, Description FROM Account WHERE Name LIKE 'evt|%' ORDER BY Name];
    }

    class Run {
        String thrown = 'no exception';
        Id jobId;
        Integer before;
        List<String> name;
        List<String> detail;
    }

    static Run run(String phase, Boolean plain) {
        insert new List<Account>{ new Account(Name = 'scope1'), new Account(Name = 'scope2') };
        Run r = new Run();
        try {
            Test.startTest();
            r.jobId = Database.executeBatch(plain ? (Database.Batchable<SObject>) new Tst_BatchErrPlain() : (Database.Batchable<SObject>) new Tst_BatchErrBatch(phase));
            Test.stopTest();
        } catch (Exception e) {
            r.thrown = e.getTypeName() + ': ' + e.getMessage();
        }
        r.before = events().size();
        Test.getEventBus().deliver();
        List<Account> rows = events();
        System.assertEquals(plain ? 0 : 1, rows.size(), 'events after deliver');
        if (!rows.isEmpty()) {
            r.name = rows[0].Name.split('\\|');
            r.detail = rows[0].Description.split('\\|');
        }
        return r;
    }

    @IsTest
    static void startThrows() {
        Run r = run('START', false);
        System.assertEquals('System.IllegalArgumentException: boom in start', r.thrown);
        System.assertEquals(0, r.before, 'nothing before the bus delivers');
        System.assertEquals('START', r.name[1]);
        System.assertEquals('System.IllegalArgumentException', r.name[2]);
        System.assertEquals('boom in start', r.name[3]);
        System.assertEquals('false', r.name[4]);
        System.assertEquals('null', r.name[5], 'no scope in start');
        System.assertEquals(String.valueOf(r.jobId).left(15), r.detail[0], 'the job, as 15 characters');
        System.assertEquals('true|true|true|true|true', r.detail[1] + '|' + r.detail[2] + '|' + r.detail[3] + '|' + r.detail[4] + '|' + r.detail[5]);
        System.assertEquals('Class.Tst_BatchErrBatch.start: line 7, column 1', r.detail[6]);
    }

    @IsTest
    static void executeThrows() {
        Run r = run('EXECUTE', false);
        System.assertEquals('System.IllegalArgumentException: boom in execute', r.thrown);
        System.assertEquals(0, r.before);
        System.assertEquals('EXECUTE', r.name[1]);
        System.assertEquals('boom in execute', r.name[3]);
        System.assertEquals('false', r.name[4]);
        List<String> scope = r.name[5].split(',');
        System.assertEquals(2, scope.size(), 'the Ids of the records of the scope: ' + r.name[5]);
        System.assertEquals(18, scope[0].length());
        System.assertNotEquals(String.valueOf(r.jobId).left(15), r.detail[0], 'the event names the worker job of the scope, not the batch job');
        System.assertEquals('707', r.detail[0].left(3));
        System.assertEquals('Class.Tst_BatchErrBatch.execute: line 11, column 1', r.detail[6]);
    }

    @IsTest
    static void finishThrows() {
        Run r = run('FINISH', false);
        System.assertEquals('System.IllegalArgumentException: boom in finish', r.thrown);
        System.assertEquals('FINISH', r.name[1]);
        System.assertEquals('boom in finish', r.name[3]);
        System.assertEquals('null', r.name[5]);
        System.assertEquals(String.valueOf(r.jobId).left(15), r.detail[0]);
        System.assertEquals('Class.Tst_BatchErrBatch.finish: line 14, column 1', r.detail[6]);
    }

    @IsTest
    static void withoutRaisesPlatformEvents() {
        Run r = run('EXECUTE', true);
        System.assertEquals('System.IllegalArgumentException: boom in execute', r.thrown);
    }
}
