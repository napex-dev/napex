// Which day TODAY is against DAY_ONLY, with and without convertTimezone, for a running user fourteen and twelve hours from GMT: one row every six hours around today.
@IsTest
private class Tst_DateFunctionToday {
    static void report(String zone) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator' LIMIT 1];
        User u = new User(Alias = 'sbdft', Email = 'sbdft@example.com', EmailEncodingKey = 'UTF-8', LastName = 'SbDft', LanguageLocaleKey = 'en_US', LocaleSidKey = 'da_DK', ProfileId = p.Id, TimeZoneSidKey = zone, Username = 'sbdft' + System.currentTimeMillis() + '@example.com');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        System.runAs(u) {
            Date today = Date.today();
            List<Sb_Hist__c> made = new List<Sb_Hist__c>();
            // Names are the GMT hours from the start of the user's today.
            for (Integer h = -36; h <= 54; h += 6) {
                made.add(new Sb_Hist__c(Name = 'Sb_td ' + h, When__c = Datetime.newInstanceGmt(today, Time.newInstance(0, 0, 0, 0)).addHours(h)));
            }
            insert as system made;
            Assert.fail(
                'plain ' + names([SELECT Name FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = TODAY WITH SYSTEM_MODE ORDER BY When__c]) +
                ' | plain bind ' + names([SELECT Name FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = :today WITH SYSTEM_MODE ORDER BY When__c]) +
                ' | converted ' + names([SELECT Name FROM Sb_Hist__c WHERE DAY_ONLY(convertTimezone(When__c)) = TODAY WITH SYSTEM_MODE ORDER BY When__c]) +
                ' | converted bind ' + names([SELECT Name FROM Sb_Hist__c WHERE DAY_ONLY(convertTimezone(When__c)) = :today WITH SYSTEM_MODE ORDER BY When__c]) +
                ' | date literal on the field ' + names([SELECT Name FROM Sb_Hist__c WHERE When__c = TODAY WITH SYSTEM_MODE ORDER BY When__c])
            );
        }
    }

    static String names(List<Sb_Hist__c> rows) {
        List<String> out = new List<String>();
        for (Sb_Hist__c r : rows) out.add(r.Name.removeStart('Sb_td '));
        return String.join(out, ' ');
    }

    @IsTest
    static void kiritimati() {
        report('Pacific/Kiritimati');
    }

    @IsTest
    static void pagoPago() {
        report('Pacific/Pago_Pago');
    }
}
