@IsTest
private class Tst_UserInfoTheme {
    static User newUser(String last, String profileName) {
        return new User(
            FirstName = 'First',
            LastName = last,
            Alias = 'uit',
            Email = last.toLowerCase() + '@example.com',
            Username = last.toLowerCase() + '.theme@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = :profileName].Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    static void assertSession(String id) {
        System.assert(id.startsWith(String.valueOf(UserInfo.getOrganizationId()).substring(0, 15) + '!'), 'session id starts with the organization Id');
        System.assert(id.length() > 20);
    }

    @IsTest
    static void themeDisplayed() {
        System.assertEquals('Theme3', UserInfo.getUiThemeDisplayed());
    }

    @IsTest
    static void theme() {
        System.assertEquals('Theme3', UserInfo.getUiTheme());
    }

    @IsTest
    static void userType() {
        System.assertEquals('Standard', UserInfo.getUserType());
    }

    @IsTest
    static void sessionId() {
        assertSession(UserInfo.getSessionId());
    }

    @IsTest
    static void organizationName() {
        System.assertEquals([SELECT Name FROM Organization].Name, UserInfo.getOrganizationName());
    }

    @IsTest
    static void runAsStandard() {
        User u = newUser('Standard', 'Standard User');
        insert u;
        System.runAs(u) {
            System.assertEquals('Standard|Theme3|Theme3', UserInfo.getUserType() + '|' + UserInfo.getUiThemeDisplayed() + '|' + UserInfo.getUiTheme());
            assertSession(UserInfo.getSessionId());
        }
    }

    @IsTest
    static void runAsAdmin() {
        User u = newUser('Admin', 'System Administrator');
        insert u;
        System.runAs(u) {
            System.assertEquals('Standard|Theme3|Theme3', UserInfo.getUserType() + '|' + UserInfo.getUiThemeDisplayed() + '|' + UserInfo.getUiTheme());
            assertSession(UserInfo.getSessionId());
        }
    }
}
