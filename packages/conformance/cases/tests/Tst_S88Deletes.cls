// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
@IsTest
private class Tst_S88Deletes {
    private static String named(Id id, Map<Id, String> names) {
        return id == null ? 'null' : names.containsKey(id) ? names.get(id) : 'other';
    }

    @IsTest static void merged() {
        Account master = new Account(Name = 'Sbs88 master');
        Account loser = new Account(Name = 'Sbs88 loser');
        insert new List<Account>{ master, loser };
        Map<Id, String> names = new Map<Id, String>{ master.Id => 'master' };
        merge master loser;
        List<String> out = new List<String>();
        out.add('after merge ' + named([SELECT MasterRecordId FROM Account WHERE Id = :loser.Id ALL ROWS].MasterRecordId, names));
        delete master;
        out.add('after delete ' + named([SELECT MasterRecordId FROM Account WHERE Id = :loser.Id ALL ROWS].MasterRecordId, names));
        undelete master;
        out.add('after undelete ' + named([SELECT MasterRecordId FROM Account WHERE Id = :loser.Id ALL ROWS].MasterRecordId, names));
        delete master;
        Database.emptyRecycleBin(new List<Id>{ master.Id });
        out.add('after emptying ' + named([SELECT MasterRecordId FROM Account WHERE Id = :loser.Id ALL ROWS].MasterRecordId, names));
        System.assertEquals('', String.join(out, '\n'));
    }

    private static String converted(Id lead, Map<Id, String> names) {
        Lead l = [SELECT IsConverted, ConvertedAccountId, ConvertedContactId, ConvertedOpportunityId FROM Lead WHERE Id = :lead];
        return l.IsConverted + ' ' + named(l.ConvertedAccountId, names) + ' ' + named(l.ConvertedContactId, names) + ' ' + named(l.ConvertedOpportunityId, names);
    }

    @IsTest static void convertedRecords() {
        Lead l = new Lead(LastName = 'Sbs88', Company = 'Sbs88');
        insert l;
        Database.LeadConvert lc = new Database.LeadConvert();
        lc.setLeadId(l.Id);
        lc.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
        Database.LeadConvertResult r = Database.convertLead(lc);
        Map<Id, String> names = new Map<Id, String>{ r.getAccountId() => 'account', r.getContactId() => 'contact', r.getOpportunityId() => 'opportunity' };
        List<String> out = new List<String>{ 'converted ' + converted(l.Id, names) };
        delete new Opportunity(Id = r.getOpportunityId());
        out.add('opportunity deleted ' + converted(l.Id, names));
        delete new Contact(Id = r.getContactId());
        out.add('contact deleted ' + converted(l.Id, names));
        delete new Account(Id = r.getAccountId());
        out.add('account deleted ' + converted(l.Id, names));
        out.add('filtered ' + [SELECT COUNT() FROM Lead WHERE ConvertedAccountId = :r.getAccountId()]);
        System.assertEquals('', String.join(out, '\n'));
    }

    private static String held(Id opp, Map<Id, String> names) {
        String out = 'contact ' + named([SELECT ContactId FROM Opportunity WHERE Id = :opp ALL ROWS].ContactId, names) + ' roles';
        for (OpportunityContactRole r : [SELECT ContactId, IsPrimary, IsDeleted FROM OpportunityContactRole WHERE OpportunityId = :opp ORDER BY Role ALL ROWS]) {
            out += ' (' + named(r.ContactId, names) + ' ' + r.IsPrimary + ' ' + r.IsDeleted + ')';
        }
        return out;
    }

    @IsTest static void undeletedRoles() {
        Account a = new Account(Name = 'Sbs88');
        insert a;
        Contact first = new Contact(LastName = 'Sbs88 first', AccountId = a.Id);
        Contact second = new Contact(LastName = 'Sbs88 second', AccountId = a.Id);
        insert new List<Contact>{ first, second };
        Map<Id, String> names = new Map<Id, String>{ first.Id => 'first', second.Id => 'second' };
        List<String> out = new List<String>();
        Opportunity o = new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today(), ContactId = first.Id);
        insert o;
        out.add('made ' + held(o.Id, names));
        OpportunityContactRole role = [SELECT Id FROM OpportunityContactRole WHERE OpportunityId = :o.Id];
        role.Role = 'Business User';
        update role;
        delete role;
        out.add('role deleted ' + held(o.Id, names));
        Database.UndeleteResult back = Database.undelete(role.Id, false);
        out.add('role undeleted ' + back.isSuccess() + Sb_S88.why(back.getErrors()) + ' ' + held(o.Id, names));
        out.add('deleted again ' + Database.delete(role.Id, false).isSuccess());
        OpportunityContactRole other = new OpportunityContactRole(OpportunityId = o.Id, ContactId = second.Id, IsPrimary = true, Role = 'Decision Maker');
        out.add('other primary ' + Sb_S88.inserted(other) + ' ' + held(o.Id, names));
        back = Database.undelete(role.Id, false);
        out.add('old undeleted beside it ' + back.isSuccess() + Sb_S88.why(back.getErrors()) + ' ' + held(o.Id, names));
        delete o;
        out.add('opportunity deleted ' + held(o.Id, names));
        undelete o;
        out.add('opportunity undeleted ' + held(o.Id, names));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void undeletedContact() {
        Contact first = new Contact(LastName = 'Sbs88 first');
        insert first;
        Map<Id, String> names = new Map<Id, String>{ first.Id => 'first' };
        Opportunity o = new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today(), ContactId = first.Id);
        insert o;
        List<String> out = new List<String>();
        delete first;
        out.add('contact deleted ' + held(o.Id, names));
        undelete first;
        out.add('contact undeleted ' + held(o.Id, names));
        System.assertEquals('', String.join(out, '\n'));
    }
}
