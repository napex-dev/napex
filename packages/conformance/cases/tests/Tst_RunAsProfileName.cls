@IsTest
private class Tst_RunAsProfileName {
    static User named(String profileName) {
        return new User(
            Alias = 'newUser',
            Email = 'newuser@testorg.com',
            EmailEncodingKey = 'UTF-8',
            LastName = 'Testing',
            LanguageLocaleKey = 'en_US',
            LocaleSidKey = 'en_US',
            Profile = new Profile(Name = profileName),
            TimeZoneSidKey = 'America/Los_Angeles',
            UserName = 'sbprofilename@testorg.com'
        );
    }

    // A user built with a Profile record that has only a Name, as runAs's user: the answer is the outcome of the block, shown in the failure message.
    @IsTest
    static void profileByNameInRunAs() {
        String out = '';
        try {
            System.runAs(named('Standard User')) {
                out += 'ran ' + (UserInfo.getUserId() != null) + ' profile ' + (UserInfo.getProfileId() != null);
            }
        } catch (Exception e) {
            out += e.getTypeName() + ' ' + e.getMessage();
        }
        System.assert(false, out);
    }

    @IsTest
    static void profileByNameInsert() {
        String out = '';
        try {
            User u = named('Standard User');
            insert u;
            out += 'inserted ' + [SELECT Profile.Name FROM User WHERE Id = :u.Id].Profile.Name;
        } catch (Exception e) {
            out += e.getTypeName() + ' ' + e.getMessage();
        }
        System.assert(false, out);
    }
}
