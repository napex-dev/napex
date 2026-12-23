@IsTest
private class Tst_NumberFormatLocale {
    static Integer seq = 0;

    static User newUser(String locale) {
        seq++;
        return new User(
            LastName = 'Fmt' + seq,
            Alias = 'nf' + seq,
            Email = 'fmt' + seq + '@example.com',
            Username = 'fmt' + seq + '.numfmt@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = locale,
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    @IsTest
    static void decimalDaDk() {
        User u = newUser('da_DK');
        insert u;
        System.runAs(u) {
            System.assertEquals('75.000', Decimal.valueOf('75000.0').format());
            System.assertEquals('1.234.567,891', Decimal.valueOf('1234567.891').format());
            System.assertEquals('1.234,568', Decimal.valueOf('1234.5678').format());
            System.assertEquals('0,5', Decimal.valueOf('0.5').format());
            System.assertEquals('-1.500,25', Decimal.valueOf('-1500.25').format());
            System.assertEquals('1.000.000', Decimal.valueOf('1000000').format());
            System.assertEquals('0', Decimal.valueOf('0.00').format());
            System.assertEquals('999', Decimal.valueOf('999').format());
        }
    }

    @IsTest
    static void integerAndLongDaDk() {
        User u = newUser('da_DK');
        insert u;
        System.runAs(u) {
            System.assertEquals('75.000', (75000).format());
            System.assertEquals('-1.500', (-1500).format());
            System.assertEquals('0', (0).format());
            System.assertEquals('999', (999).format());
            System.assertEquals('1.000', (1000).format());
            System.assertEquals('-999.999', (-999999).format());
            System.assertEquals('2.147.483.647', (2147483647).format());
            System.assertEquals('1.234.567.890.123', 1234567890123L.format());
        }
    }

    @IsTest
    static void doubleDaDk() {
        User u = newUser('da_DK');
        insert u;
        System.runAs(u) {
            System.assertEquals('1.234.567,891', (1234567.891).format());
            System.assertEquals('0,1', (0.1).format());
        }
    }

    @IsTest
    static void decimalEnUs() {
        User u = newUser('en_US');
        insert u;
        System.runAs(u) {
            System.assertEquals('75,000', Decimal.valueOf('75000.0').format());
            System.assertEquals('1,234,567.891', Decimal.valueOf('1234567.891').format());
            System.assertEquals('-1,500.25', Decimal.valueOf('-1500.25').format());
            System.assertEquals('0.5', Decimal.valueOf('0.5').format());
            System.assertEquals('-1,500', (-1500).format());
            System.assertEquals('999', (999).format());
        }
    }

    @IsTest
    static void switchBackAfterRunAs() {
        User u = newUser('da_DK');
        insert u;
        System.runAs(u) {
            System.assertEquals('75.000', (75000).format());
        }
        System.assertEquals('75,000', (75000).format());
    }
}
