@IsTest
private class Tst_B4_CronTimeZone {
    class Sched implements Schedulable {
        public void execute(SchedulableContext ctx) {}
    }

    static User userIn(String zone, String suffix) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Tz' + suffix, Alias = 'tz' + suffix, Email = 'tz' + suffix + '@example.com', Username = 'tz' + suffix + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = zone, LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        return u;
    }

    static String nextFire(String name) {
        Id jobId = System.schedule(name, '0 30 2 * * ?', new Sched());
        CronTrigger ct = [SELECT NextFireTime, StartTime FROM CronTrigger WHERE Id = :jobId];
        return ct.NextFireTime.formatGmt('HH:mm:ss');
    }

    @IsTest
    static void byUserZone() {
        User tokyo = userIn('Asia/Tokyo', 'a');
        User paris = userIn('Europe/Paris', 'b');
        List<String> out = new List<String>();
        out.add('running ' + UserInfo.getTimeZone().getID() + ' org ' + [SELECT TimeZoneSidKey FROM Organization].TimeZoneSidKey + ' next ' + nextFire('Tst B4 run'));
        System.runAs(tokyo) { out.add('tokyo ' + UserInfo.getTimeZone().getID() + ' next ' + nextFire('Tst B4 tokyo')); }
        System.runAs(paris) { out.add('paris ' + UserInfo.getTimeZone().getID() + ' next ' + nextFire('Tst B4 paris')); }
        System.assertEquals('running America/Los_Angeles org America/Los_Angeles next 10:30:00 | tokyo Asia/Tokyo next 17:30:00 | paris Europe/Paris next 01:30:00', String.join(out, ' | '));
    }
}
