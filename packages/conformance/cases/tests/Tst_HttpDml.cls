@IsTest
private class Tst_HttpDml {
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

    @IsTest
    static void emptyListInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new List<Account>();
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void emptyListDatabaseInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Database.insert(new List<Account>(), false);
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void insertNull() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        try { insert (Account) null; } catch (Exception e) { }
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void insertNullList() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        try { insert (List<Account>) null; } catch (Exception e) { }
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void failedPartialInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Database.insert(new Account(), false);
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void duplicateListInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Account a = new Account(Name = 'a');
        try { insert new List<Account>{ a, a }; } catch (Exception e) { }
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void deleteNullId() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        try { delete new Account(); } catch (Exception e) { }
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void rollbackAfterDml() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Savepoint sp = Database.setSavepoint();
        Database.rollback(sp);
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void dmlThenSavepointThenRollbackInStartTest() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Test.startTest();
        Savepoint sp = Database.setSavepoint();
        insert new Account(Name = 'a');
        Database.rollback(sp);
        System.assert(false, 'R: ' + callout());
        Test.stopTest();
    }

    @IsTest
    static void insertThenSavepoint() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Savepoint sp = Database.setSavepoint();
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void savepointThenInsert() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        insert new Account(Name = 'a');
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void insertSavepointInsertRollback() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        insert new Account(Name = 'a');
        Savepoint sp = Database.setSavepoint();
        insert new Account(Name = 'b');
        Database.rollback(sp);
        System.assert(false, 'R: ' + callout());
    }

    @IsTest
    static void savepointRollbackNoDml() {
        Test.setMock(HttpCalloutMock.class, new Ok());
        Savepoint sp = Database.setSavepoint();
        Database.rollback(sp);
        System.assert(false, 'R: ' + callout());
    }
}
