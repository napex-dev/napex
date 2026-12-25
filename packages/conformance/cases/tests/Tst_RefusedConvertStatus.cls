@IsTest
private class Tst_RefusedConvertStatus {
    private static List<Database.LeadConvert> converts(List<String> names) {
        List<Lead> leads = new List<Lead>();
        for (String name : names) leads.add(new Lead(LastName = name, Company = name + ' co'));
        insert as system leads;
        String status = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel;
        List<Database.LeadConvert> out = new List<Database.LeadConvert>();
        for (Lead l : leads) {
            Database.LeadConvert lc = new Database.LeadConvert();
            lc.setLeadId(l.Id);
            lc.setConvertedStatus(l.LastName.contains('nostatus') ? 'Sbcv no such status' : status);
            out.add(lc);
        }
        return out;
    }

    private static String after() {
        List<String> converted = new List<String>();
        for (Lead l : [SELECT LastName FROM Lead WHERE LastName LIKE 'Sbcv%' AND IsConverted = true]) converted.add(l.LastName);
        converted.sort();
        Sb_ConvertJob.ran.sort();
        return 'ran ' + Sb_ConvertJob.ran + ' converted ' + converted;
    }

    private static void allOrNone(List<Database.LeadConvert> lcs) {
        String seen = 'accepted';
        Test.startTest();
        try {
            Database.convertLead(lcs);
        } catch (DmlException e) {
            seen = e.getNumDml() + ' ' + e.getDmlIndex(0) + ' ' + e.getDmlType(0) + ' ' + e.getMessage().replaceAll('[0-9]+/[0-9]+/[0-9]{4}', 'today');
        }
        seen += ' | counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
        Test.stopTest();
        System.assertEquals('', seen + ' ;; ' + after());
    }

    private static void partial(List<Database.LeadConvert> lcs) {
        List<String> results = new List<String>();
        Test.startTest();
        for (Database.LeadConvertResult r : Database.convertLead(lcs, false)) {
            String out = '' + r.isSuccess();
            for (Database.Error e : r.getErrors()) out += ' ' + e.getStatusCode() + ' ' + e.getMessage().substringBefore('\n\nTrigger');
            results.add(out);
        }
        String seen = String.join(results, ' & ') + ' | counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
        Test.stopTest();
        System.assertEquals('', seen + ' ;; ' + after());
    }

    @IsTest
    static void statusFirst() {
        allOrNone(converts(new List<String>{ 'Sbcv nostatus', 'Sbcv good' }));
    }

    @IsTest
    static void statusFirstPartial() {
        partial(converts(new List<String>{ 'Sbcv nostatus', 'Sbcv good' }));
    }

    @IsTest
    static void statusLast() {
        allOrNone(converts(new List<String>{ 'Sbcv good', 'Sbcv nostatus' }));
    }

    @IsTest
    static void statusThenTrigger() {
        allOrNone(converts(new List<String>{ 'Sbcv nostatus', 'Sbcv bad' }));
    }

    @IsTest
    static void triggerThenStatus() {
        allOrNone(converts(new List<String>{ 'Sbcv bad', 'Sbcv nostatus' }));
    }

    @IsTest
    static void statusThenStatus() {
        allOrNone(converts(new List<String>{ 'Sbcv good', 'Sbcv nostatus one', 'Sbcv nostatus two' }));
    }

    @IsTest
    static void alreadyConvertedFirst() {
        List<Database.LeadConvert> lcs = converts(new List<String>{ 'Sbcv twice', 'Sbcv good' });
        Database.convertLead(lcs[0]);
        Sb_ConvertJob.ran.clear();
        allOrNone(lcs);
    }

    @IsTest
    static void noLeadFirst() {
        List<Database.LeadConvert> lcs = converts(new List<String>{ 'Sbcv good' });
        Database.LeadConvert empty = new Database.LeadConvert();
        empty.setConvertedStatus(lcs[0].getConvertedStatus());
        lcs.add(0, empty);
        allOrNone(lcs);
    }
}
