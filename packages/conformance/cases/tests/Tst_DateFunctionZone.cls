// Which time zone a date function and convertTimezone use: a running user far from the org's zone, by a half hour and by fourteen hours.
@IsTest
private class Tst_DateFunctionZone {
    static void report(String zone) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator' LIMIT 1];
        User u = new User(Alias = 'sbdfz', Email = 'sbdfz@example.com', EmailEncodingKey = 'UTF-8', LastName = 'SbDfz', LanguageLocaleKey = 'en_US', LocaleSidKey = 'da_DK', ProfileId = p.Id, TimeZoneSidKey = zone, Username = 'sbdfz' + System.currentTimeMillis() + '@example.com');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        System.runAs(u) {
            insert as system new List<Sb_Hist__c>{
                new Sb_Hist__c(Name = 'Sb_tz 1', When__c = Datetime.newInstanceGmt(2023, 12, 31, 20, 0, 0)),
                new Sb_Hist__c(Name = 'Sb_tz 2', When__c = Datetime.newInstanceGmt(2024, 3, 10, 9, 45, 0))
            };
            List<String> rows = new List<String>();
            for (AggregateResult r : [SELECT Name n, DAY_ONLY(When__c) o, HOUR_IN_DAY(When__c) h, DAY_ONLY(convertTimezone(When__c)) co, HOUR_IN_DAY(convertTimezone(When__c)) ch, CALENDAR_YEAR(convertTimezone(When__c)) cy, DAY_IN_WEEK(convertTimezone(When__c)) dw
                FROM Sb_Hist__c WHERE Name LIKE 'Sb_tz%' WITH SYSTEM_MODE GROUP BY Name, DAY_ONLY(When__c), HOUR_IN_DAY(When__c), DAY_ONLY(convertTimezone(When__c)), HOUR_IN_DAY(convertTimezone(When__c)), CALENDAR_YEAR(convertTimezone(When__c)), DAY_IN_WEEK(convertTimezone(When__c)) ORDER BY Name]) {
                rows.add(r.get('n') + ' ' + r.get('o') + ' ' + r.get('h') + ' / ' + r.get('co') + ' ' + r.get('ch') + ' ' + r.get('cy') + ' ' + r.get('dw'));
            }
            insert as system new Sb_Hist__c(Name = 'Sb_tz noon', When__c = Datetime.newInstanceGmt(Date.today(), Time.newInstance(12, 0, 0, 0)));
            Integer plain = [SELECT COUNT() FROM Sb_Hist__c WHERE Name = 'Sb_tz noon' AND DAY_ONLY(When__c) = TODAY WITH SYSTEM_MODE];
            Integer converted = [SELECT COUNT() FROM Sb_Hist__c WHERE Name = 'Sb_tz noon' AND DAY_ONLY(convertTimezone(When__c)) = TODAY WITH SYSTEM_MODE];
            Assert.fail(UserInfo.getTimeZone().getID() + ' | ' + String.join(rows, ' | ') + ' | today ' + plain + ' ' + converted);
        }
    }

    @IsTest
    static void kolkata() {
        report('Asia/Kolkata');
    }

    @IsTest
    static void kiritimati() {
        report('Pacific/Kiritimati');
    }
}
