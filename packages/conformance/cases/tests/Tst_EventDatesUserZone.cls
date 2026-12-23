@IsTest
private class Tst_EventDatesUserZone {
    static User userIn(String zone, String suffix) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Ev' + suffix, Alias = 'ev' + suffix, Email = 'ev' + suffix + '@example.com', Username = 'ev' + suffix + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = zone, LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        return u;
    }

    static String saved(Event e) {
        insert e;
        Event r = [SELECT ActivityDateTime, ActivityDate, EndDate, DurationInMinutes, StartDateTime, EndDateTime FROM Event WHERE Id = :e.Id];
        return 'adt=' + r.ActivityDateTime.formatGmt('yyyy-MM-dd HH:mm') + ' ad=' + r.ActivityDate + ' ed=' + r.EndDate + ' dur=' + r.DurationInMinutes + ' end=' + r.EndDateTime.formatGmt('yyyy-MM-dd HH:mm');
    }

    @IsTest
    static void acrossMidnight() {
        User paris = userIn('Europe/Paris', 'a');
        Datetime late = Datetime.newInstanceGmt(2030, 3, 4, 23, 30, 0);
        Datetime early = Datetime.newInstanceGmt(2030, 3, 4, 0, 30, 0);
        List<String> out = new List<String>();
        System.runAs(paris) {
            out.add('start late GMT ' + saved(new Event(Subject = 'a', StartDateTime = late, EndDateTime = late.addMinutes(60))));
            out.add('start early GMT ' + saved(new Event(Subject = 'b', StartDateTime = early, DurationInMinutes = 30)));
            out.add('winter ' + saved(new Event(Subject = 'c', StartDateTime = Datetime.newInstanceGmt(2030, 1, 4, 22, 30, 0), DurationInMinutes = 120)));
        }
        System.assertEquals('start late GMT adt=2030-03-04 23:30 ad=2030-03-05 00:00:00 ed=2030-03-05 00:00:00 dur=60 end=2030-03-05 00:30 | start early GMT adt=2030-03-04 00:30 ad=2030-03-04 00:00:00 ed=2030-03-04 00:00:00 dur=30 end=2030-03-04 01:00 | winter adt=2030-01-04 22:30 ad=2030-01-04 00:00:00 ed=2030-01-05 00:00:00 dur=120 end=2030-01-05 00:30', String.join(out, ' | '));
    }
}
