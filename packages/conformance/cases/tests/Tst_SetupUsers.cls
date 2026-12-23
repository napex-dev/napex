@IsTest
private class Tst_SetupUsers {
    // The describe lists User.CommunityNickname as required and not defaulted; the org fills it on insert.
    @IsTest
    static void userInsertedWithoutACommunityNickname() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(
            LastName = 'Sandbar',
            Alias = 'sbar',
            Email = 'sandbar@example.com',
            Username = 'sandbar.user@example.com.sbx',
            ProfileId = p.Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
        insert u;
        System.assertEquals('005', String.valueOf(u.Id).substring(0, 3));
        System.assertEquals('Sandbar', [SELECT LastName FROM User WHERE Id = :u.Id].LastName);
    }
}
