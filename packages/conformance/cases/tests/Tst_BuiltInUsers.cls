// Observations are reported through Assert.fail so the recording carries them in the method's message.
// The users every org has besides the running user, and the Guest user of the site Sb_Site (org/main/default/sites). A username carries the organization's Id, which a run replaces with <org>.
@IsTest
private class Tst_BuiltInUsers {
    static String described(User u) {
        String org = '00d[0-9a-z]{15}';
        return u.Name + '/' + u.Username.replaceAll(org, '<org>') + '/' + u.Alias + '/' + u.UserType + '/' + u.IsActive + '/' + u.FirstName + '/' + u.LastName + '/' + u.Email.replaceAll(org, '<org>') + '/' + u.CommunityNickname + '/' + u.TimeZoneSidKey + '/' + u.LocaleSidKey + '/' + u.LanguageLocaleKey + '/' + u.EmailEncodingKey;
    }

    @IsTest
    static void automatedProcess() {
        List<User> rows = [SELECT Name, Username, Alias, UserType, IsActive, FirstName, LastName, Email, CommunityNickname, TimeZoneSidKey, LocaleSidKey, LanguageLocaleKey, EmailEncodingKey FROM User WHERE UserType = 'AutomatedProcess' AND Name = 'Automated Process'];
        Assert.fail('count ' + rows.size() + ' | ' + (rows.isEmpty() ? '' : described(rows[0])));
    }

    @IsTest
    static void guestUserOfASite() {
        List<String> out = new List<String>();
        for (User u : [SELECT Name, Username, Alias, UserType, IsActive, FirstName, LastName, Email, CommunityNickname, TimeZoneSidKey, LocaleSidKey, LanguageLocaleKey, EmailEncodingKey, Profile.Name, Profile.UserType, Profile.UserLicense.Name FROM User WHERE UserType = 'Guest']) {
            out.add(described(u) + '/' + u.Profile.Name + '/' + u.Profile.UserType + '/' + u.Profile.UserLicense.Name);
        }
        Site s = [SELECT Name, GuestUserId FROM Site WHERE Name = 'Sb_Site'];
        out.add('site guest is a Guest user ' + ([SELECT COUNT() FROM User WHERE Id = :s.GuestUserId AND UserType = 'Guest'] == 1));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void searchByTypeAndActive() {
        List<String> out = new List<String>();
        out.add('standard active ' + ([SELECT COUNT() FROM User WHERE UserType = 'Standard' AND IsActive = TRUE] >= 1));
        out.add('guest active ' + [SELECT COUNT() FROM User WHERE UserType = 'Guest' AND IsActive = TRUE]);
        out.add('automated process active ' + [SELECT COUNT() FROM User WHERE Name = 'Automated Process' AND IsActive = TRUE]);
        Assert.fail(String.join(out, ' | '));
    }
}
