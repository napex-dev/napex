@IsTest
private class Tst_Q90Page {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static String edited(Account a) {
        try {
            PageReference p = new ApexPages.StandardController(a).edit();
            String url = p == null ? 'null' : p.getUrl();
            return url.replace(String.valueOf(a.Id), 'ID').replace(String.valueOf(a.Id).left(15), 'ID15');
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void editUrl() {
        Account a = new Account(Name = 'Edit');
        insert a;
        List<String> out = new List<String>();
        out.add('no page set ' + edited(a));
        Test.setCurrentPage(new PageReference('/apex/Sb_Some?id=' + a.Id + '&x=a b&y=%2F'));
        out.add('page set ' + edited(a));
        Test.setCurrentPage(new PageReference('/' + a.Id));
        out.add('record page ' + edited(a));
        show(out);
    }

    @IsTest
    static void formattingInRunAs() {
        User u = new User(LastName = 'Zone', Alias = 'q90zone', Email = 'q90zone@example.com', Username = 'q90zone' + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Asia/Tokyo', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id);
        insert u;
        Datetime at = Datetime.newInstanceGmt(2024, 3, 5, 20, 7, 9);
        List<String> out = new List<String>();
        out.add('outside ' + lines(at));
        System.runAs(u) {
            out.add('inside ' + lines(at));
        }
        show(out);
    }

    static String lines(Datetime at) {
        Datetime made = Datetime.newInstance(2024, 3, 5, 1, 0, 0);
        return at.format() + ' | ' + at.format('yyyy-MM-dd HH:mm z') + ' | ' + String.valueOf(at) + ' | ' + at.date() + ' | ' + at.hour() + ' | made ' + made.formatGmt('HH:mm') + ' | ' + Datetime.valueOf('2024-03-05 01:00:00').formatGmt('HH:mm') + ' | ' + Date.newInstance(2024, 3, 5).format() + ' | ' + Decimal.valueOf('1234.5').format();
    }

    class Failing implements Queueable {
        public void execute(QueueableContext ctx) {
            throw new CalloutException('boom');
        }
    }

    @IsTest
    static void failedJob() {
        Id jobId;
        List<String> out = new List<String>();
        try {
            Test.startTest();
            jobId = System.enqueueJob(new Failing());
            Test.stopTest();
            out.add('no throw');
        } catch (Exception e) {
            out.add(e.getTypeName() + ': ' + e.getMessage());
        }
        for (AsyncApexJob j : [SELECT Status, NumberOfErrors, ExtendedStatus, JobType, CompletedDate, JobItemsProcessed, TotalJobItems FROM AsyncApexJob WHERE Id = :jobId]) {
            out.add(j.JobType + ' ' + j.Status + ' errors ' + j.NumberOfErrors + ' extended ' + j.ExtendedStatus + ' completed ' + (j.CompletedDate != null) + ' items ' + j.JobItemsProcessed + '/' + j.TotalJobItems);
        }
        show(out);
    }
}
