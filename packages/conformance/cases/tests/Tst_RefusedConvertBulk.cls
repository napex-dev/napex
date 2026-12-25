@IsTest
private class Tst_RefusedConvertBulk {
    private static List<Database.LeadConvert> converts(List<String> names) {
        List<Lead> leads = new List<Lead>();
        for (String name : names) leads.add(new Lead(LastName = name, Company = name + ' co'));
        insert as system leads;
        String status = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel;
        List<Database.LeadConvert> out = new List<Database.LeadConvert>();
        for (Lead l : leads) {
            Database.LeadConvert lc = new Database.LeadConvert();
            lc.setLeadId(l.Id);
            lc.setConvertedStatus(status);
            out.add(lc);
        }
        return out;
    }

    private static void seen(List<String> names, Boolean allOrNone) {
        List<Database.LeadConvert> lcs = converts(names);
        Test.startTest();
        try {
            Database.convertLead(lcs, allOrNone);
        } catch (DmlException e) {
        }
        Test.stopTest();
        Sb_ConvertJob.ran.sort();
        System.assertEquals('', 'fired ' + String.join(Sb_ConvertJob.fired, ', ') + ' ;; ran ' + String.join(Sb_ConvertJob.ran, ', '));
    }

    @IsTest
    static void partial() {
        seen(new List<String>{ 'Sbcv good', 'Sbcv bad' }, false);
    }

    @IsTest
    static void allOrNone() {
        seen(new List<String>{ 'Sbcv good', 'Sbcv bad' }, true);
    }

    @IsTest
    static void partialWithoutARefusal() {
        seen(new List<String>{ 'Sbcv good', 'Sbcv other' }, false);
    }
}
