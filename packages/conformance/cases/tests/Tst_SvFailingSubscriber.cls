// What a subscriber keeps and shares: its writes when it fails, its limits and its mixed DML. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvFailingSubscriber {
    static String state() {
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbsv%' ORDER BY Name]) names.add(a.Name);
        return 'rows [' + String.join(names, ',') + '] seen [' + String.join(Sb_SvFail.seen, ',') + '] dml=' + Limits.getDmlStatements() + ' dmlRows=' + Limits.getDmlRows();
    }

    static void publish(String kind) {
        EventBus.publish(new Sb_Event2__e(Note__c = 'sbsv ' + kind));
    }

    static String deliver() {
        try {
            Test.getEventBus().deliver();
            return 'delivered';
        } catch (Exception e) {
            return 'caught ' + e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void throwsAtDeliver() {
        publish('throw');
        String first = deliver();
        String after = state();
        Assert.fail(first + ' | ' + after + ' | again ' + deliver() + ' | ' + state());
    }

    @IsTest
    static void throwsAtStopTest() {
        Test.startTest();
        publish('throw');
        String first = 'stopped';
        try {
            Test.stopTest();
        } catch (Exception e) {
            first = 'caught ' + e.getTypeName() + ' ' + e.getMessage();
        }
        Assert.fail(first + ' | ' + state());
    }

    @IsTest
    static void throwsAfterTheTest() {
        publish('throw');
    }

    @IsTest
    static void twoEventsOneThrows() {
        publish('ok');
        publish('throw');
        Assert.fail(deliver() + ' | ' + state());
    }

    @IsTest
    static void addsAnError() {
        publish('adderror');
        Assert.fail(deliver() + ' | ' + state());
    }

    @IsTest
    static void publishesThenThrows() {
        publish('publishthenthrow');
        String first = deliver();
        String after = state();
        Assert.fail(first + ' | ' + after + ' | ' + deliver() + ' | ' + state());
    }

    @IsTest
    static void limitsOfADelivery() {
        insert new Account(Name = 'Sbsv own 1');
        insert new Account(Name = 'Sbsv own 2');
        List<Account> read = [SELECT Id FROM Account];
        publish('ok');
        String before = state();
        Assert.fail(before + ' | ' + deliver() + ' | ' + state() + ' queries=' + Limits.getQueries());
    }

    @IsTest
    static void mixedDmlAcrossTheDelivery() {
        insert new Account(Name = 'Sbsv own');
        publish('role');
        String first = deliver();
        Assert.fail(first + ' | roles ' + [SELECT COUNT() FROM UserRole WHERE DeveloperName = 'Sbsv_role'] + ' | ' + state());
    }

    @IsTest
    static void setupDmlAfterADelivery() {
        publish('ok');
        String first = deliver();
        String role = 'saved';
        try {
            insert new UserRole(Name = 'Sbsv after', DeveloperName = 'Sbsv_after');
        } catch (Exception e) {
            role = e.getMessage();
        }
        Assert.fail(first + ' | ' + role);
    }
}
