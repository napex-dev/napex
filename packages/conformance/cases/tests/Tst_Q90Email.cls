@IsTest
private class Tst_Q90Email {
    @IsTest
    static void userEmailCase() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User'];
        User u = new User(LastName = 'CaseEmail', Alias = 'q90mail', Email = 'MiXed.Case@Example.COM', Username = 'Q90Mail.Case@' + UserInfo.getOrganizationId() + '.Example.com',
            TimeZoneSidKey = 'Europe/Paris', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        User read = [SELECT Email, Username, LastName, Alias FROM User WHERE Id = :u.Id];
        List<String> out = new List<String>();
        out.add('memory ' + u.Email);
        out.add('soql ' + read.Email);
        out.add('username ' + read.Username.substringBefore('@'));
        out.add('alias ' + read.Alias);
        System.runAs(u) {
            out.add('userinfo ' + UserInfo.getUserEmail());
            out.add('username info ' + UserInfo.getUserName().substringBefore('@'));
        }
        Contact c = new Contact(LastName = 'CaseEmail', Email = 'MiXed.Case@Example.COM');
        insert c;
        out.add('contact ' + [SELECT Email FROM Contact WHERE Id = :c.Id].Email);
        u.Email = 'Another.One@Example.com';
        update u;
        out.add('update ' + [SELECT Email FROM User WHERE Id = :u.Id].Email);
        out.add('filter ' + [SELECT COUNT() FROM User WHERE Email = 'ANOTHER.one@example.com' AND Id = :u.Id]);
        System.assertEquals('', String.join(out, '\n'));
    }
}
