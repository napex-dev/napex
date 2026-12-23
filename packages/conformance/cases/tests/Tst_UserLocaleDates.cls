@IsTest
private class Tst_UserLocaleDates {
    // Each method ends in a failing assertion, so the recording holds every line it saw.

    static User newUser(String locale, String suffix) {
        return new User(
            LastName = 'Loc' + suffix,
            Alias = 'l' + suffix,
            Email = 'loc' + suffix + '@example.com',
            Username = 'loc' + suffix + '.userlocale@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            TimeZoneSidKey = 'America/Los_Angeles',
            LocaleSidKey = locale,
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    @IsTest
    static void enUs() {
        User u = newUser('en_US', 'us');
        insert u;
        List<String> seen = new List<String>();
        System.runAs(u) {
            for (String s : new List<String>{ '04/02/2019', '7/02/2019', '12/31/19', '2019-04-02', '13/01/2019', '02/30/2019' }) {
                try { seen.add(String.valueOf(Date.parse(s))); } catch (Exception e) { seen.add(e.getTypeName() + ': ' + e.getMessage()); }
            }
            for (String s : new List<String>{ '04/02/2019, 1:05 PM', '7/2/2019, 12:00 AM', '04/02/2019 1:05 PM', '04/02/2019' }) {
                try { seen.add(Datetime.parse(s).format('yyyy-MM-dd HH:mm:ss')); } catch (Exception e) { seen.add(e.getTypeName() + ': ' + e.getMessage()); }
            }
            seen.add(Datetime.newInstance(2026, 3, 10, 13, 5, 7).format());
            seen.add(Datetime.newInstance(2025, 12, 29, 12, 0, 0).format('YYYY-MM-dd yyyy'));
            seen.add(Datetime.newInstance(2027, 1, 2, 12, 0, 0).format('YYYY-MM-dd yyyy'));
            seen.add(Datetime.newInstance(2026, 6, 15, 12, 0, 0).format('YY YYY YYYY w'));
            seen.add(System.now().format('YYYY') + '' == String.valueOf(System.today().year()) ? 'this year' : 'other');
        }
        System.assertEquals('', String.join(seen, ' | '));
    }

    @IsTest
    static void daDk() {
        User u = newUser('da_DK', 'dk');
        insert u;
        List<String> seen = new List<String>();
        System.runAs(u) {
            seen.add(Datetime.newInstance(2025, 12, 29, 12, 0, 0).format('YYYY-MM-dd yyyy'));
            seen.add(Datetime.newInstance(2027, 1, 2, 12, 0, 0).format('YYYY-MM-dd yyyy'));
            seen.add(Datetime.newInstance(2026, 6, 15, 12, 0, 0).format('YY YYY YYYY w'));
        }
        System.assertEquals('', String.join(seen, ' | '));
    }

    @IsTest
    static void numbersEs() {
        User u = newUser('es', 'es');
        insert u;
        List<String> seen = new List<String>();
        System.runAs(u) {
            seen.add((2019).format());
            seen.add((999).format());
            seen.add((12345).format());
            seen.add((-1234567).format());
            seen.add(1234567890123L.format());
            seen.add(Decimal.valueOf('1234.5678').format());
            seen.add(Decimal.valueOf('12345.5').format());
            seen.add((1234.5).format());
        }
        System.assertEquals('', String.join(seen, ' | '));
    }
}
