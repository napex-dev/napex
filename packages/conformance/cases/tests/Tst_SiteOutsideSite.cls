// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SiteOutsideSite {
    @IsTest
    static void portalUser() {
        List<String> out = new List<String>();
        User u = new User(Username = 'test@force.com', Email = 'test@force.com', CommunityNickname = 'test');
        try { out.add('null password ' + Site.createPortalUser(u, '001x000xxx35tPN', null)); } catch (Exception e) { out.add('null password ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('password ' + Site.createPortalUser(u, '001x000xxx35tPN', 'abcd1234')); } catch (Exception e) { out.add('password ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('four args ' + Site.createPortalUser(u, Id.valueOf('001000000000001AAA'), 'abcd1234', false)); } catch (Exception e) { out.add('four args ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('empty user ' + Site.createPortalUser(new User(), '001x000xxx35tPN', null)); } catch (Exception e) { out.add('empty user ' + e.getTypeName() + ' ' + e.getMessage()); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest(SeeAllData=true)
    static void externalUserSeeAll() {
        List<String> out = new List<String>();
        User u = new User(Username = 'test@force.com', Email = 'test@force.com', FirstName = 'FirstName', LastName = 'LastName', CommunityNickname = 'test', LocaleSidKey = 'en_US', TimeZoneSidKey = 'GMT', LanguageLocaleKey = 'en_US', EmailEncodingKey = 'UTF-8');
        try { out.add('async ' + Network.createExternalUserAsync(u, new Contact(LastName = 'LastName'), new Account(Name = 'A'))); } catch (Exception e) { out.add('async ' + e.getTypeName() + ' ' + e.getMessage()); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void externalUser() {
        List<String> out = new List<String>();
        User u = new User(Username = 'test@force.com', Email = 'test@force.com', FirstName = 'FirstName', LastName = 'LastName', CommunityNickname = 'test', LocaleSidKey = 'en_US', TimeZoneSidKey = 'GMT', LanguageLocaleKey = 'en_US', EmailEncodingKey = 'UTF-8');
        Account acc = new Account(Name = 'Account for LastName');
        Contact c = new Contact(LastName = 'LastName');
        try { String uuid = Network.createExternalUserAsync(u, c, acc); out.add('async ' + uuid); } catch (Exception e) { out.add('async ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('empty async ' + Network.createExternalUserAsync(new User(), new Contact(LastName = 'X'), new Account(Name = 'X'))); } catch (Exception e) { out.add('empty async ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('external ' + Site.createExternalUser(u, null, 'pw', false)); } catch (Exception e) { out.add('external ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { Site.setExperienceId('abc'); out.add('experience ok'); } catch (Exception e) { out.add('experience ' + e.getTypeName() + ' ' + e.getMessage()); }
        Assert.fail(String.join(out, ' | '));
    }
}
