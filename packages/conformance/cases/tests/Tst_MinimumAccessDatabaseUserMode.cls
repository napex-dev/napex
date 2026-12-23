// A Minimum Access user (never inserted, named by a Profile reference, as the DML Lib tests make it) saving Case through Database methods with AccessLevel.USER_MODE.
// Each statement is its own test method, because the first refusal may end the test whatever the catch says.
@IsTest
private class Tst_MinimumAccessDatabaseUserMode {
    static User unsaved() {
        return new User(Alias = 'newUser', Email = 'newuser@testorg.com', EmailEncodingKey = 'UTF-8', LastName = 'Testing', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', Profile = new Profile(Name = 'Minimum Access - Salesforce'), TimeZoneSidKey = 'America/Los_Angeles', Username = 'btcdmllibuser@testorg.com');
    }

    static void caught(String label, Exception e) {
        Assert.fail(label + ' caught ' + e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void upsertAllOrNone() {
        Case one = new Case(Status = 'New', Origin = 'Web', Subject = 'Test 1');
        insert one;
        System.runAs(unsaved()) {
            try { Database.upsert(new List<Case>{ one }, true, AccessLevel.USER_MODE); } catch (Exception e) { caught('upsert', e); }
        }
        Assert.fail('upsert did not throw');
    }

    @IsTest
    static void upsertPartial() {
        Case one = new Case(Status = 'New', Origin = 'Web', Subject = 'Test 1');
        insert one;
        System.runAs(unsaved()) {
            try {
                List<Database.UpsertResult> r = Database.upsert(new List<Case>{ one }, false, AccessLevel.USER_MODE);
                Assert.fail('partial ' + r.size() + ' ' + r[0].isSuccess() + (r[0].isSuccess() ? '' : ' ' + r[0].getErrors()[0].getStatusCode() + ' ' + r[0].getErrors()[0].getMessage()));
            } catch (Exception e) { caught('partial', e); }
        }
    }

    @IsTest
    static void insertPartial() {
        System.runAs(unsaved()) {
            try {
                List<Database.SaveResult> r = Database.insert(new List<Case>{ new Case(Status = 'New', Origin = 'Web', Subject = 'x') }, false, AccessLevel.USER_MODE);
                Assert.fail('partial ' + r.size() + ' ' + r[0].isSuccess() + (r[0].isSuccess() ? '' : ' ' + r[0].getErrors()[0].getStatusCode() + ' ' + r[0].getErrors()[0].getMessage()));
            } catch (Exception e) { caught('insert partial', e); }
        }
    }

    @IsTest
    static void updatePartial() {
        Case one = new Case(Status = 'New', Origin = 'Web', Subject = 'Test 1');
        insert one;
        System.runAs(unsaved()) {
            try {
                List<Database.SaveResult> r = Database.update(new List<Case>{ one }, false, AccessLevel.USER_MODE);
                Assert.fail('partial ' + r.size() + ' ' + r[0].isSuccess() + (r[0].isSuccess() ? '' : ' ' + r[0].getErrors()[0].getStatusCode() + ' ' + r[0].getErrors()[0].getMessage()));
            } catch (Exception e) { caught('update partial', e); }
        }
    }

    @IsTest
    static void deletePartial() {
        Case one = new Case(Status = 'New', Origin = 'Web', Subject = 'Test 1');
        insert one;
        System.runAs(unsaved()) {
            try {
                List<Database.DeleteResult> r = Database.delete(new List<Case>{ one }, false, AccessLevel.USER_MODE);
                Assert.fail('partial ' + r.size() + ' ' + r[0].isSuccess() + (r[0].isSuccess() ? '' : ' ' + r[0].getErrors()[0].getStatusCode() + ' ' + r[0].getErrors()[0].getMessage()));
            } catch (Exception e) { caught('delete partial', e); }
        }
    }

    @IsTest
    static void insertCase() {
        System.runAs(unsaved()) {
            try { Database.insert(new List<Case>{ new Case(Status = 'New', Origin = 'Web', Subject = 'x') }, true, AccessLevel.USER_MODE); } catch (Exception e) { caught('insert', e); }
        }
        Assert.fail('insert did not throw');
    }

    @IsTest
    static void statementUpsert() {
        Case one = new Case(Status = 'New', Origin = 'Web', Subject = 'Test 1');
        insert one;
        System.runAs(unsaved()) {
            try { upsert as user one; } catch (Exception e) { caught('statement', e); }
        }
        Assert.fail('statement did not throw');
    }
}
