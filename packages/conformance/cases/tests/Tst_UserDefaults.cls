// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_UserDefaults {
    static User build(String alias, String profileName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        return new User(LastName = 'Sbdefaults', FirstName = 'Sb', Alias = alias, Email = alias + '@example.com', Username = alias + '.defaults@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
    }

    @IsTest
    static void isActiveAndUserTypeOnInsert() {
        User u = build('sbd1', 'System Administrator');
        insert u;
        List<String> out = new List<String>();
        out.add('in memory active ' + u.IsActive + ' type ' + u.UserType);
        User r = [SELECT IsActive, UserType, Name FROM User WHERE Id = :u.Id];
        out.add('read active ' + r.IsActive + ' type ' + r.UserType + ' name ' + r.Name);
        out.add('like active ' + [SELECT COUNT() FROM User WHERE Name LIKE '%Sbdefaults%' AND IsActive = TRUE]);
        out.add('standard ' + [SELECT COUNT() FROM User WHERE Id = :u.Id AND UserType = 'Standard']);
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void explicitInactive() {
        User u = build('sbd2', 'System Administrator');
        u.IsActive = false;
        insert u;
        Assert.fail('inactive read ' + [SELECT IsActive FROM User WHERE Id = :u.Id].IsActive + ' activeCount ' + [SELECT COUNT() FROM User WHERE Id = :u.Id AND IsActive = TRUE]);
    }

    @IsTest
    static void userTypeAfterProfileChange() {
        User u = build('sbd3', 'Standard User');
        insert u;
        String before = [SELECT UserType FROM User WHERE Id = :u.Id].UserType;
        u.ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
        update u;
        String after = [SELECT UserType FROM User WHERE Id = :u.Id].UserType;
        String write;
        try {
            User w = new User(Id = u.Id);
            w.put('UserType', 'Guest');
            write = 'put ok';
        } catch (Exception e) {
            write = e.getTypeName() + ' ' + e.getMessage();
        }
        Assert.fail('before ' + before + ' after ' + after + ' write ' + write);
    }
}
