@IsTest
private class Tst_ParseUnderRunAs {
    // Each method ends in a failing assertion, so the recording holds every line it saw.

    @IsTest
    static void parseReadsWhichLocale() {
        User u = new User(
            LastName = 'Parse',
            Alias = 'prs',
            Email = 'parse@example.com',
            Username = 'parse.runas@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            TimeZoneSidKey = 'America/Los_Angeles',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
        insert u;
        List<String> seen = new List<String>{ UserInfo.getLocale() };
        System.runAs(u) {
            seen.add(UserInfo.getLocale());
            for (String s : new List<String>{ '31-12-2019', '31.12.2019', '12/31/2019', '04/02/2019', '1.2.2019', '01.02.19', '32.01.2019', '29.02.2019', '2019-12-31' }) {
                try { seen.add(String.valueOf(Date.parse(s))); } catch (Exception e) { seen.add(e.getTypeName() + ': ' + e.getMessage()); }
            }
            for (String s : new List<String>{ '31.12.2019 13.05', '12/31/2019 1:05 PM', '1.2.2019 9.05', '31.12.19 13.05', '31.12.2019 13:05', '31.12.2019, 13.05', '31.12.2019 24.00', '31.12.2019' }) {
                try { seen.add(Datetime.parse(s).format('yyyy-MM-dd HH:mm:ss')); } catch (Exception e) { seen.add(e.getTypeName() + ': ' + e.getMessage()); }
            }
            seen.add(Date.newInstance(2019, 12, 31).format());
        }
        System.assertEquals('', String.join(seen, ' | '));
    }
}
