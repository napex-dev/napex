@IsTest
private class Tst_S88Refusals {
    private static List<String> results(List<Database.SaveResult> saves) {
        List<String> out = new List<String>();
        for (Database.SaveResult r : saves) out.add('row ' + Sb_S88.saved(r));
        return out;
    }

    @IsTest static void refusedRowAndFailingTrigger() {
        Account had = new Account(Name = 'had');
        insert had;
        List<String> out = new List<String>();
        List<Account> rows = new List<Account>{ new Account(Id = had.Id, Name = 'Sbs88 id'), new Account(Name = 'Sbs88 ok'), new Account(Name = 'Sbs88 throw') };
        try { out.addAll(results(Database.insert(rows, false))); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.addAll(Sb_S88.seen);
        out.add('left ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sbs88%']);
        Sb_S88.seen.clear();
        rows = new List<Account>{ new Account(Name = 'Sbs88 throw'), new Account(Id = had.Id, Name = 'Sbs88 id') };
        try { out.addAll(results(Database.insert(rows, false))); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.addAll(Sb_S88.seen);
        Sb_S88.seen.clear();
        rows = new List<Account>{ new Account(Id = had.Id, Name = 'Sbs88 id'), new Account(Name = 'Sbs88 acc add'), new Account(Name = 'Sbs88 ok') };
        try { out.addAll(results(Database.insert(rows, false))); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.addAll(Sb_S88.seen);
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void selfUpdateInADeleteTrigger() {
        Account a = new Account(Name = 'Sbs88 self');
        insert a;
        List<String> out = new List<String>();
        try { delete a; out.add('deleted'); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.addAll(Sb_S88.seen);
        Account after = [SELECT Site, IsDeleted FROM Account WHERE Id = :a.Id ALL ROWS];
        out.add('left ' + after.Site + ' ' + after.IsDeleted);
        System.assertEquals('', String.join(out, '\n'));
    }

    private static Id noRole() {
        return Id.valueOf('00E000000000001');
    }

    @IsTest static void roleUnderNoRole() {
        List<String> out = new List<String>();
        out.add('insert ' + Sb_S88.inserted(new UserRole(Name = 'Sbs88 role', ParentRoleId = noRole())));
        try { insert new UserRole(Name = 'Sbs88 role', ParentRoleId = noRole()); } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        out.add('then an account ' + Sb_S88.inserted(new Account(Name = 'Sbs88')));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void roleUnderNoRoleAfterAnAccount() {
        insert new Account(Name = 'Sbs88');
        System.assertEquals('', Sb_S88.inserted(new UserRole(Name = 'Sbs88 role', ParentRoleId = noRole())));
    }

    @IsTest static void roleMovedUnderNoRole() {
        UserRole r = new UserRole(Name = 'Sbs88 role');
        insert r;
        r.ParentRoleId = noRole();
        List<String> out = new List<String>{ 'update ' + Sb_S88.updated(r) };
        try { update r; } catch (Exception e) { out.add(Sb_S88.thrown(e)); }
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void stageChangedByATrigger() {
        List<String> out = new List<String>();
        out.add('insert to won ' + Sb_S88.inserted(new Opportunity(Name = 'Sbs88 stage', StageName = 'Prospecting', Description = 'Closed Won', CloseDate = Date.today())));
        out.add('insert to lost ' + Sb_S88.inserted(new Opportunity(Name = 'Sbs88 stage', StageName = 'Prospecting', Description = 'Closed Lost', CloseDate = Date.today())));
        out.add('insert from won ' + Sb_S88.inserted(new Opportunity(Name = 'Sbs88 stage', StageName = 'Closed Won', Description = 'Qualification', CloseDate = Date.today())));
        Opportunity o = new Opportunity(Name = 'Sbs88 stage', StageName = 'Prospecting', CloseDate = Date.today());
        insert o;
        out.add('update to won ' + Sb_S88.updated(new Opportunity(Id = o.Id, Description = 'Closed Won')));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void duplicateRuleBesideOtherChecks() {
        insert new Sb_Probe__c(Name = 'first', Code__c = 'sbs88');
        List<String> out = new List<String>();
        out.add('duplicate ' + Sb_S88.inserted(new Sb_Probe__c(Name = 'a', Code__c = 'sbs88')));
        out.add('duplicate and rule ' + Sb_S88.inserted(new Sb_Probe__c(Name = 'b', Code__c = 'sbs88', Marker__c = 'refuse')));
        out.add('duplicate and too long ' + Sb_S88.inserted(new Sb_Probe__c(Name = 'c', Code__c = 'sbs88', Note__c = 'x'.repeat(81))));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void uniqueFieldBesideOtherChecks() {
        insert new Sb_Parent__c(Name = 'first', Ext__c = 'sbs88');
        List<String> out = new List<String>();
        out.add('unique ' + Sb_S88.inserted(new Sb_Parent__c(Name = 'a', Ext__c = 'sbs88')));
        out.add('unique and rule ' + Sb_S88.inserted(new Sb_Parent__c(Name = 'Sbs88 vr', Ext__c = 'sbs88')));
        out.add('unique and too long ' + Sb_S88.inserted(new Sb_Parent__c(Name = 'c', Ext__c = 'sbs88', Tier__c = 'x'.repeat(21))));
        insert new Sb_Alert__c(Name = 'first', Code__c = 'sbs88', Ext__c = 'sbs88');
        out.add('alert rule ' + Sb_S88.inserted(new Sb_Alert__c(Name = 'a', Code__c = 'sbs88')));
        out.add('unique and alert rule ' + Sb_S88.inserted(new Sb_Alert__c(Name = 'b', Code__c = 'sbs88', Ext__c = 'sbs88')));
        System.assertEquals('', String.join(out, '\n'));
    }

    private static String wf(Id id) {
        Sb_Wf__c r = [SELECT Amount__c, Note__c, Done__c FROM Sb_Wf__c WHERE Id = :id];
        return 'amount ' + r.Amount__c + ' note ' + r.Note__c;
    }

    @IsTest static void workflowUpdateAndTheRules() {
        List<String> out = new List<String>();
        Sb_Wf__c a = new Sb_Wf__c(Name = 'Sbs88 vr', Code__c = 'TRIG');
        String told = Sb_S88.inserted(a);
        out.add('validation ' + told + (a.Id == null ? '' : ' ' + wf(a.Id)));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void workflowUpdateAndTheDuplicateRule() {
        List<String> out = new List<String>();
        for (Integer i = 0; i < 2; i++) {
            Sb_Wf__c a = new Sb_Wf__c(Name = 'Sbs88 dup', Code__c = 'ALL');
            out.add('insert ' + Sb_S88.inserted(a) + (a.Id == null ? '' : ' ' + wf(a.Id)));
        }
        out.add('plain duplicate ' + Sb_S88.inserted(new Sb_Wf__c(Name = 'Sbs88 dup', Note__c = 'all changes')));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void workflowUpdateAndTheFlows() {
        Sb_Wf__c a = new Sb_Wf__c(Name = 'Sbs88 flow', Code__c = 'ALL');
        insert a;
        List<String> out = new List<String>{ 'insert ' + wf(a.Id) + ' after runs ' + [SELECT COUNT() FROM Sb_Probe__c WHERE Name = 'Sbs88 after flow'] };
        update a;
        out.add('update ' + wf(a.Id) + ' after runs ' + [SELECT COUNT() FROM Sb_Probe__c WHERE Name = 'Sbs88 after flow']);
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void apexFaultNumbers() {
        List<String> ids = new List<String>();
        List<String> out = new List<String>();
        for (Integer i = 0; i < 2; i++) {
            try { insert new Sb_Flow__c(Name = 'a', Mode__c = 'faultact'); out.add('no exception'); } catch (DmlException e) {
                Matcher m = Pattern.compile('Error ID: ([0-9]+-[0-9]+ \\(-?[0-9]+\\))').matcher(e.getDmlMessage(0));
                if (m.find()) ids.add(m.group(1));
                out.add(e.getDmlMessage(0).replaceAll('Error ID: [0-9]+-[0-9]+ \\(-?[0-9]+\\)', 'Error ID: shaped'));
            }
        }
        out.add('numbers ' + ids.size() + ' distinct ' + new Set<String>(ids).size());
        System.assertEquals('', String.join(out, '\n'));
    }
}
