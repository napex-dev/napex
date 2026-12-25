@IsTest
private class Tst_RefusedConvert {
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

    private static String counted() {
        return 'counted ' + Limits.getQueueableJobs() + ' ' + Limits.getFutureCalls();
    }

    private static String sorted(List<String> values) {
        values.sort();
        return '(' + String.join(values, ', ') + ')';
    }

    private static List<String> jobsRan(Integer rows) {
        return rows == 1 ? Sb_ConvertJob.ran : new List<String>(new Set<String>(Sb_ConvertJob.ran));
    }

    private static String after(Integer rows) {
        List<String> accounts = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbcv%']) accounts.add(a.Name);
        List<String> contacts = new List<String>();
        for (Contact c : [SELECT LastName FROM Contact WHERE LastName LIKE 'Sbcv%']) contacts.add(c.LastName);
        List<String> opportunities = new List<String>();
        for (Opportunity o : [SELECT Name FROM Opportunity WHERE Name LIKE 'Sbcv%']) opportunities.add(o.Name);
        List<String> converted = new List<String>();
        for (Lead l : [SELECT LastName FROM Lead WHERE LastName LIKE 'Sbcv%' AND IsConverted = true]) converted.add(l.LastName);
        return 'ran ' + sorted(jobsRan(rows)) + ' | ' + counted() + ' | accounts ' + sorted(accounts) + ' | contacts ' + sorted(contacts) + ' | opportunities ' + sorted(opportunities) + ' | converted ' + sorted(converted);
    }

    private static String told(Database.LeadConvertResult r) {
        String out = r.isSuccess() + ' ids ' + (r.getAccountId() != null) + ' ' + (r.getContactId() != null) + ' ' + (r.getOpportunityId() != null);
        for (Database.Error e : r.getErrors()) out += ' ' + e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields();
        return out;
    }

    private static void allOrNone(List<String> names) {
        List<Database.LeadConvert> lcs = converts(names);
        String seen = 'accepted';
        Test.startTest();
        try {
            if (lcs.size() == 1) Database.convertLead(lcs[0]);
            else Database.convertLead(lcs);
        } catch (DmlException e) {
            seen = e.getMessage();
        }
        seen += ' | ' + counted();
        Test.stopTest();
        System.assertEquals('', seen + ' ;; ' + after(lcs.size()));
    }

    private static void partial(List<String> names) {
        List<Database.LeadConvert> lcs = converts(names);
        List<String> results = new List<String>();
        Test.startTest();
        if (lcs.size() == 1) results.add(told(Database.convertLead(lcs[0], false)));
        else for (Database.LeadConvertResult r : Database.convertLead(lcs, false)) results.add(told(r));
        String seen = String.join(results, ' & ') + ' | ' + counted();
        Test.stopTest();
        System.assertEquals('', seen + ' ;; ' + after(lcs.size()));
    }

    @IsTest
    static void oneAllOrNone() {
        allOrNone(new List<String>{ 'Sbcv bad' });
    }

    @IsTest
    static void onePartial() {
        partial(new List<String>{ 'Sbcv bad' });
    }

    @IsTest
    static void oneAllOrNoneRefusedAfterTheWrite() {
        allOrNone(new List<String>{ 'Sbcv late' });
    }

    @IsTest
    static void onePartialRefusedAfterTheWrite() {
        partial(new List<String>{ 'Sbcv late' });
    }

    @IsTest
    static void listAllOrNone() {
        allOrNone(new List<String>{ 'Sbcv good', 'Sbcv bad' });
    }

    @IsTest
    static void listPartial() {
        partial(new List<String>{ 'Sbcv good', 'Sbcv bad', 'Sbcv other' });
    }

    @IsTest
    static void listPartialRefusedFirst() {
        partial(new List<String>{ 'Sbcv bad', 'Sbcv good' });
    }

    @IsTest
    static void listPartialRefusedAfterTheWrite() {
        partial(new List<String>{ 'Sbcv good', 'Sbcv late' });
    }

    @IsTest
    static void listAllOrNoneRefusedFirst() {
        allOrNone(new List<String>{ 'Sbcv bad', 'Sbcv good' });
    }

    @IsTest
    static void afterEarlierJobs() {
        List<Database.LeadConvert> lcs = converts(new List<String>{ 'Sbcv bad' });
        Test.startTest();
        Sb_ConvertJob.queue('earlier');
        Database.convertLead(lcs[0], false);
        String seen = counted();
        Test.stopTest();
        System.assertEquals('', seen + ' ;; ' + after(1));
    }
}
