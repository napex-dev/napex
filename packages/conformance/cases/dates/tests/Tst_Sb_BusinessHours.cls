@IsTest
private class Tst_Sb_BusinessHours {
    static String seen() {
        List<BusinessHours> rows = [SELECT Id, Name FROM BusinessHours WHERE Name = 'Default' OR Name LIKE 'Sb %' ORDER BY Name];
        String out = 'hours ' + rows.size() + ' holidays ' + [SELECT COUNT() FROM Holiday WHERE Name LIKE 'Sb %'];
        for (BusinessHours b : rows) {
            if (b.Name == 'Sb Day') {
                out += ' day 06-04 ' + BusinessHours.isWithin(b.Id, Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0));
                out += ' holiday ' + BusinessHours.isWithin(b.Id, Datetime.newInstanceGmt(2025, 6, 5, 10, 0, 0));
            }
        }
        return out;
    }

    @IsTest
    static void withoutAllData() {
        System.assertEquals('hours 12 holidays 12 day 06-04 true holiday false', seen());
    }

    @IsTest(SeeAllData=true)
    static void withAllData() {
        System.assertEquals('hours 12 holidays 12 day 06-04 true holiday false', seen());
    }
}
