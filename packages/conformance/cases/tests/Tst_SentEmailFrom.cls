@IsTest
private class Tst_SentEmailFrom {
    static EmailMessage sendAbout(Id what) {
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        m.setToAddresses(new List<String>{ 'foobar@example.com' });
        m.setPlainTextBody('See Spot run.');
        m.setSubject('from whom');
        m.setWhatId(what);
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m });
        return [SELECT FromAddress, FromName, ValidatedFromAddress FROM EmailMessage WHERE RelatedToId = :what];
    }

    @IsTest
    static void runningUser() {
        Account a = new Account(Name = 'From Me');
        insert a;
        EmailMessage e = sendAbout(a.Id);
        System.assertEquals(UserInfo.getUserEmail(), e.FromAddress);
    }

    @IsTest
    static void otherUser() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(Alias = 'sbfrom', Email = 'sb.from@example.com', EmailEncodingKey = 'UTF-8', LastName = 'From', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', ProfileId = p.Id, TimeZoneSidKey = 'GMT', Username = 'sb.from.' + System.currentTimeMillis() + '@example.com');
        insert u;
        System.runAs(u) {
            Account a = new Account(Name = 'From Them');
            insert a;
            EmailMessage e = sendAbout(a.Id);
            System.assertEquals('sb.from@example.com', e.FromAddress);
            System.assertEquals('sb.from@example.com', e.ValidatedFromAddress);
            System.assertEquals('From', e.FromName);
        }
    }
}
