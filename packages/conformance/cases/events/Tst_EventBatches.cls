@IsTest
private class Tst_EventBatches {
    static List<Sb_Event__e> events(Integer count) {
        List<Sb_Event__e> out = new List<Sb_Event__e>();
        for (Integer i = 0; i < count; i++) out.add(new Sb_Event__e(Note__c = 'n', Count__c = i));
        return out;
    }

    static String sizes() {
        List<String> out = new List<String>();
        for (String s : Evt_Log.seen) out.add(s.substringBetween('size=', ' ') + ' from ' + s.substringBetween('[n/', '.'));
        return String.join(out, ', ');
    }

    @IsTest
    static void onePublishOf450() {
        List<Database.SaveResult> results = EventBus.publish(events(450));
        System.assertEquals(450, results.size());
        System.assertEquals('1 450', Limits.getDmlStatements() + ' ' + Limits.getDmlRows());
        Test.getEventBus().deliver();
        System.assertEquals('450 from 0', sizes());
    }

    @IsTest
    static void twoPublishesOf225() {
        EventBus.publish(events(225));
        EventBus.publish(events(225));
        Test.getEventBus().deliver();
        System.assertEquals('450 from 0', sizes());
    }
}
