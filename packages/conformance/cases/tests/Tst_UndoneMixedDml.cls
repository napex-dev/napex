@IsTest
private class Tst_UndoneMixedDml {
    static List<String> log = new List<String>();

    private static void save(String what, SObject row) {
        try {
            insert as system row;
            log.add(what + ' ok');
        } catch (DmlException e) {
            log.add(what + ' ' + e.getDmlType(0).name() + ' ' + e.getDmlMessage(0));
        }
    }

    private static Account account(String name) {
        return new Account(Name = 'Sbmdml ' + name);
    }

    private static UserRole role(String name) {
        return new UserRole(Name = 'Sbmdml ' + name);
    }

    private static void report() {
        Assert.fail(String.join(log, ' | '));
    }

    @IsTest
    static void refusedBeforeWriteDataThenSetup() {
        save('account', account('a early'));
        save('role', role('a'));
        save('account after', account('a after'));
        report();
    }

    @IsTest
    static void refusedAfterWriteDataThenSetup() {
        save('account', account('b late'));
        save('role', role('b'));
        save('account after', account('b after'));
        report();
    }

    @IsTest
    static void refusedRequiredDataThenSetup() {
        save('account', new Account());
        save('role', role('c'));
        report();
    }

    @IsTest
    static void refusedPartialDataThenSetup() {
        Database.SaveResult result = Database.insert(account('d late'), false, AccessLevel.SYSTEM_MODE);
        log.add('account ' + result.isSuccess());
        save('role', role('d'));
        report();
    }

    @IsTest
    static void refusedRequiredSetupThenData() {
        save('role', new UserRole());
        save('account', account('e'));
        save('role after', role('e after'));
        report();
    }

    @IsTest
    static void rolledBackDataThenSetup() {
        Savepoint sp = Database.setSavepoint();
        save('account', account('g'));
        Database.rollback(sp);
        save('role', role('g'));
        save('account after', account('g after'));
        report();
    }

    @IsTest
    static void rolledBackSetupThenData() {
        Savepoint sp = Database.setSavepoint();
        save('role', role('h'));
        Database.rollback(sp);
        save('account', account('h'));
        save('role after', role('h after'));
        report();
    }

    @IsTest
    static void dataBeforeTheSavepointThenSetup() {
        save('account before', account('i before'));
        Savepoint sp = Database.setSavepoint();
        save('account', account('i'));
        Database.rollback(sp);
        save('role', role('i'));
        report();
    }

    @IsTest
    static void setupBeforeTheSavepointThenData() {
        save('role before', role('j before'));
        Savepoint sp = Database.setSavepoint();
        save('role', role('j'));
        Database.rollback(sp);
        save('account', account('j'));
        report();
    }
}
