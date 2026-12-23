@IsTest
private class Tst_EmailTarget {
    static Messaging.SingleEmailMessage toUser(Id userId) {
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        m.setSubject('Sandbar target');
        m.setHtmlBody('<p>x</p>');
        m.setPlainTextBody('x');
        m.setTargetObjectId(userId);
        m.setSaveAsActivity(false);
        return m;
    }

    static User makeUser(String suffix, Boolean active) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(
            LastName = 'Sandbar' + suffix,
            Alias = 'sb' + suffix,
            Email = 'sandbar' + suffix + '@example.com',
            Username = 'sandbar.' + suffix + '@example.com.sbx',
            ProfileId = p.Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US',
            IsActive = active
        );
        insert u;
        return u;
    }

    @IsTest
    static void activeUserSendsAndCounts() {
        User u = makeUser('a', true);
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ toUser(u.Id) });
        System.debug('success ' + rs[0].isSuccess() + ' errors ' + rs[0].getErrors());
        System.debug('invocations ' + Limits.getEmailInvocations());
        System.debug('email invocations ' + Limits.getEmailInvocations() + ' of ' + Limits.getLimitEmailInvocations());
    }

    @IsTest
    static void inactiveUser() {
        User u = makeUser('i', false);
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ toUser(u.Id) }, false);
        System.debug('success ' + rs[0].isSuccess() + ' errors ' + rs[0].getErrors());
        System.debug('invocations ' + Limits.getEmailInvocations());
    }

    @IsTest
    static void severalUsersInOneCall() {
        User u1 = makeUser('b', true);
        User u2 = makeUser('c', true);
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ toUser(u1.Id), toUser(u2.Id), toUser(UserInfo.getUserId()) });
        for (Messaging.SendEmailResult r : rs) System.debug('success ' + r.isSuccess() + ' ' + r.getErrors().size());
        System.debug('invocations ' + Limits.getEmailInvocations());
    }

    @IsTest
    static void userAndContactTargetsTogether() {
        Contact c = new Contact(LastName = 'Sandbar', Email = 'sandbar@example.invalid');
        insert c;
        Messaging.SingleEmailMessage mc = toUser(c.Id);
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ toUser(UserInfo.getUserId()), mc }, false);
        for (Messaging.SendEmailResult r : rs) System.debug('success ' + r.isSuccess() + ' ' + r.getErrors());
        System.debug('invocations ' + Limits.getEmailInvocations());
    }

    @IsTest
    static void deletedContactTarget() {
        Contact c = new Contact(LastName = 'Sandbar', Email = 'sandbar@example.invalid');
        insert c;
        delete c;
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ toUser(c.Id) }, false);
        System.debug('success ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
    }
}
