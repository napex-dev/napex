// The limits a platform event trigger sees, and what is left of an event a failing future published after commit. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvEventLimits {
    static String own() {
        return 'own queries=' + Limits.getLimitQueries() + ' cpu=' + Limits.getLimitCpuTime();
    }

    @future
    static void publishThenThrow() {
        EventBus.publish(new Sb_Event2__e(Note__c = 'sbsv ok'));
        Integer x = 1 / 0;
    }

    @IsTest
    static void atDeliver() {
        EventBus.publish(new Sb_Event2__e(Note__c = 'sbsv limits'));
        Test.getEventBus().deliver();
        Assert.fail(String.join(Sb_SvFail.seen, ',') + ' | ' + own());
    }

    @IsTest
    static void atStopTest() {
        Test.startTest();
        EventBus.publish(new Sb_Event2__e(Note__c = 'sbsv limits'));
        Test.stopTest();
        Assert.fail(String.join(Sb_SvFail.seen, ',') + ' | ' + own());
    }

    @IsTest
    static void eventOfAFailedFuture() {
        Test.startTest();
        publishThenThrow();
        String first = 'stopped';
        try {
            Test.stopTest();
        } catch (Exception e) {
            first = 'caught ' + e.getTypeName();
        }
        String at = 'seen [' + String.join(Sb_SvFail.seen, ',') + ']';
        Test.getEventBus().deliver();
        Assert.fail(first + ' | ' + at + ' | after deliver [' + String.join(Sb_SvFail.seen, ',') + '] accounts=' + [SELECT COUNT() FROM Account WHERE Name = 'Sbsv ok']);
    }
}
