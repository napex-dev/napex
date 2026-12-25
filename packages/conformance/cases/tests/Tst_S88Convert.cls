@IsTest
private class Tst_S88Convert {
    private static String status() {
        return [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel;
    }

    private static Database.LeadConvert convert(String company, String lastName) {
        Lead l = new Lead(Company = company, LastName = lastName);
        insert l;
        Database.LeadConvert lc = new Database.LeadConvert();
        lc.setLeadId(l.Id);
        lc.setConvertedStatus(status());
        return lc;
    }

    private static String limited() {
        return Limits.getDmlStatements() + ' ' + Limits.getDmlRows();
    }

    private static String told(Database.LeadConvertResult r) {
        String out = r.isSuccess() + ' ids ' + (r.getAccountId() != null) + ' ' + (r.getContactId() != null) + ' ' + (r.getOpportunityId() != null);
        for (Database.Error e : r.getErrors()) out += ' [' + e.getStatusCode() + ' | ' + Sb_S88.masked(e.getMessage()) + ' | ' + e.getFields() + ']';
        return out;
    }

    private static String left() {
        return 'left ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sbs88%'] + ' ' + [SELECT COUNT() FROM Contact WHERE LastName LIKE 'Sbs88%'] + ' ' + [SELECT COUNT() FROM Opportunity WHERE Name LIKE 'Sbs88%'] + ' ' + [SELECT COUNT() FROM Lead WHERE LastName LIKE 'Sbs88%' AND IsConverted = true];
    }

    private static void refusal(String company, String lastName, String oppName) {
        List<String> out = new List<String>();
        Database.LeadConvert first = convert(company, lastName);
        if (oppName != null) first.setOpportunityName(oppName);
        Database.LeadConvert second = convert(company, lastName);
        if (oppName != null) second.setOpportunityName(oppName);
        Test.startTest();
        try { out.add('partial ' + told(Database.convertLead(first, false))); } catch (Exception e) { out.add('partial ' + Sb_S88.thrown(e)); }
        out.add('counted ' + limited());
        out.add(left());
        try { out.add('all ' + told(Database.convertLead(second))); } catch (Exception e) { out.add('all ' + Sb_S88.thrown(e)); }
        out.add('counted ' + limited());
        out.add(left());
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void accountTrigger() { refusal('Sbs88 acc add', 'Sbs88 lead', null); }
    @IsTest static void contactTrigger() { refusal('Sbs88 co', 'Sbs88 con add', null); }
    @IsTest static void contactTriggerOnAField() { refusal('Sbs88 co', 'Sbs88 con field', null); }
    @IsTest static void opportunityTrigger() { refusal('Sbs88 co', 'Sbs88 lead', 'Sbs88 opp add'); }
    @IsTest static void opportunityRule() { refusal('Sbs88 co', 'Sbs88 lead', 'Sbs88 opp vr'); }

    @IsTest static void accountTriggerThrows() { refusal('Sbs88 throw', 'Sbs88 lead', null); }

    private static void listRefusal(String badLast) {
        List<String> out = new List<String>();
        List<Database.LeadConvert> lcs = new List<Database.LeadConvert>{ convert('Sbs88 co', 'Sbs88 good'), convert('Sbs88 co', badLast) };
        Test.startTest();
        try { for (Database.LeadConvertResult r : Database.convertLead(lcs, false)) out.add('partial ' + told(r)); } catch (Exception e) { out.add('partial ' + Sb_S88.thrown(e)); }
        out.add('counted ' + limited());
        out.add(left());
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void listContactTrigger() { listRefusal('Sbs88 con add'); }
    @IsTest static void listContactTriggerFirst() {
        List<String> out = new List<String>();
        List<Database.LeadConvert> lcs = new List<Database.LeadConvert>{ convert('Sbs88 co', 'Sbs88 con add'), convert('Sbs88 co', 'Sbs88 good') };
        Test.startTest();
        try { Database.convertLead(lcs); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.add('counted ' + limited());
        out.add(left());
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void listTriggerRuns() {
        List<String> out = new List<String>();
        List<Database.LeadConvert> lcs = new List<Database.LeadConvert>{ convert('Sbcv good co', 'Sbcv good'), convert('Sbcv bad co', 'Sbs88 con add'), convert('Sbcv other co', 'Sbcv other') };
        Test.startTest();
        for (Database.LeadConvertResult r : Database.convertLead(lcs, false)) out.add(String.valueOf(r.isSuccess()));
        out.add('counted ' + limited() + ' jobs ' + Limits.getQueueableJobs());
        out.addAll(Sb_ConvertJob.fired);
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void counts() {
        List<String> out = new List<String>();
        Database.LeadConvert plain = convert('Sbs88 co', 'Sbs88 one');
        plain.setDoNotCreateOpportunity(true);
        Database.LeadConvert full = convert('Sbs88 co', 'Sbs88 two');
        List<Database.LeadConvert> two = new List<Database.LeadConvert>{ convert('Sbs88 co', 'Sbs88 three'), convert('Sbs88 co', 'Sbs88 four') };
        List<Database.LeadConvert> bare = new List<Database.LeadConvert>{ convert('Sbs88 co', 'Sbs88 five'), convert('Sbs88 co', 'Sbs88 six'), convert('Sbs88 co', 'Sbs88 seven') };
        for (Database.LeadConvert lc : bare) lc.setDoNotCreateOpportunity(true);
        Account a = new Account(Name = 'Sbs88 existing');
        insert a;
        Contact c = new Contact(LastName = 'Sbs88 existing', AccountId = a.Id);
        insert c;
        Database.LeadConvert intoHad = convert('Sbs88 co', 'Sbs88 eight');
        intoHad.setAccountId(a.Id);
        intoHad.setContactId(c.Id);
        Database.LeadConvert refused = convert('Sbs88 co', 'Sbs88 nine');
        refused.setConvertedStatus('Sbs88 no status');
        Test.startTest();
        String was = limited();
        Database.convertLead(plain);
        out.add('one without opportunity ' + was + ' -> ' + limited());
        Database.convertLead(full);
        out.add('one with opportunity ' + limited());
        Database.convertLead(two);
        out.add('two with opportunities ' + limited());
        Database.convertLead(bare);
        out.add('three without ' + limited());
        Database.convertLead(intoHad);
        out.add('into existing with opportunity ' + limited());
        out.add('refused ' + Database.convertLead(refused, false).isSuccess() + ' ' + limited());
        try { Database.convertLead(refused); } catch (Exception e) { out.add('refused all or none ' + limited()); }
        out.add('none ' + Database.convertLead(new List<Database.LeadConvert>(), false).size() + ' ' + limited());
        System.assertEquals('', String.join(out, '\n'));
    }
}
