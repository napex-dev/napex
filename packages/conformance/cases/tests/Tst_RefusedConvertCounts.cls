@IsTest
private class Tst_RefusedConvertCounts {
    private static String counted() {
        return Limits.getQueries() + ' ' + Limits.getQueryRows() + ' ' + Limits.getSoslQueries();
    }

    private static void convert(String name, String status) {
        Lead l = new Lead(LastName = name, Company = name + ' co');
        insert as system l;
        Database.LeadConvert lc = new Database.LeadConvert();
        lc.setLeadId(l.Id);
        lc.setConvertedStatus(status == null ? [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel : status);
        Test.startTest();
        List<Lead> earlier = [SELECT Id FROM Lead WHERE LastName LIKE 'Sbrq%'];
        List<List<SObject>> found = [FIND 'Sbrq' IN ALL FIELDS RETURNING Lead(Id)];
        String seen = counted();
        Database.LeadConvertResult r = Database.convertLead(lc, false);
        seen += ' | ' + r.isSuccess() + ' | ' + counted();
        Test.stopTest();
        System.assertEquals('', seen);
    }

    @IsTest
    static void converted() {
        convert('Sbrq good', null);
    }

    @IsTest
    static void refusedByAnException() {
        convert('Sbrq thrown', null);
    }

    @IsTest
    static void refusedByTheStatus() {
        convert('Sbrq status', 'Sbrq no such status');
    }
}
