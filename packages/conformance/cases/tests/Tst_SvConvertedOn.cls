// Which day "already converted" names, and which day ConvertedDate holds, for users on either side of UTC. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvConvertedOn {
    static void run(String zone, String alias) {
        User u;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            u = new User(LastName = 'SvZone', Alias = alias, Email = alias + '@example.com', Username = alias + '.zone@example.com.sbx', ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id, TimeZoneSidKey = zone, LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
            insert u;
        }
        String out;
        System.runAs(u) {
            Lead l = new Lead(LastName = 'Sbcd', Company = 'Sbcd');
            insert l;
            Database.LeadConvert lc = new Database.LeadConvert();
            lc.setLeadId(l.Id);
            lc.setDoNotCreateOpportunity(true);
            lc.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
            Database.convertLead(lc);
            Date held = [SELECT ConvertedDate FROM Lead WHERE Id = :l.Id].ConvertedDate;
            String message = Database.convertLead(lc, false).getErrors()[0].getMessage();
            Date named = Date.parse(message.substringAfterLast(' on ').removeEnd('.'));
            Date utc = DateTime.now().dateGmt();
            out = 'held is the UTC day ' + (held == utc) + ', named is the UTC day ' + (named == utc);
        }
        Assert.fail(out);
    }

    @IsTest static void ahead() { run('Pacific/Kiritimati', 'sbcda'); }
    @IsTest static void behind() { run('Pacific/Pago_Pago', 'sbcdb'); }
}
