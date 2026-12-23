// variant: private-defaults
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the share rows of Account, Opportunity, Case and Lead when their default access is Private.
// What the share table of a standard object holds when its default access is Private (Account, Opportunity, Case; Contact is controlled by its account; Lead is Read: tests/Tst_StdShareRead): the owner row and its
// access-level columns, a manual share, an owner change, a delete and an undelete, and what a user sees of the record. Observations are reported through Assert.fail.
@IsTest
private class Tst_StdShareRows {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Ss' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.ss@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String name(Id who, Map<Id, String> names) {
        return names.containsKey(who) ? names.get(who) : (who == UserInfo.getUserId() ? 'me' : 'other');
    }

    // The rows of a record, each as RowCause/who and its access-level columns.
    static String rows(String objectName, Id parent, Map<Id, String> names) {
        String share = objectName + 'Share';
        List<String> columns = new List<String>();
        List<String> out = new List<String>();
        try {
            for (String column : new List<String>{ 'AccountAccessLevel', 'OpportunityAccessLevel', 'CaseAccessLevel', 'ContactAccessLevel', 'LeadAccessLevel' }) {
                if (Schema.getGlobalDescribe().get(share).getDescribe().fields.getMap().containsKey(column)) columns.add(column);
            }
            for (SObject s : Database.query('SELECT RowCause, UserOrGroupId, ' + String.join(columns, ', ') + ' FROM ' + share + ' WHERE ' + objectName + 'Id = :parent ORDER BY RowCause, UserOrGroupId')) {
                List<String> levels = new List<String>();
                for (String c : columns) levels.add(c.replace('AccessLevel', '') + '=' + s.get(c));
                out.add(s.get('RowCause') + '/' + name((Id) s.get('UserOrGroupId'), names) + ' ' + levels);
            }
        } catch (Exception e) {
            out.add(e.getTypeName() + ' ' + e.getMessage());
        }
        return String.valueOf(out);
    }

    static Integer visible(User u, String objectName, Id id) {
        Integer n;
        System.runAs(u) { n = Database.countQuery('SELECT COUNT() FROM ' + objectName + ' WHERE Id = :id'); }
        return n;
    }

    static SObject manual(String objectName, Id parent, Id who, Boolean account) {
        SObject s = Schema.getGlobalDescribe().get(objectName + 'Share').newSObject();
        s.put(objectName + 'Id', parent);
        s.put('UserOrGroupId', who);
        s.put(objectName + 'AccessLevel', 'Read');
        if (account) { s.put('OpportunityAccessLevel', 'None'); s.put('CaseAccessLevel', 'None'); }
        return s;
    }

    static String observe(String objectName, SObject rec, Boolean account) {
        User a = mk('ssa' + objectName.left(1).toLowerCase()); User b = mk('ssb' + objectName.left(1).toLowerCase());
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        insert rec;
        Id id = rec.Id;
        List<String> out = new List<String>{ 'insert ' + rows(objectName, id, n) + ' a sees ' + visible(a, objectName, id) };
        try {
            insert manual(objectName, id, a.Id, account);
            out.add('manual ' + rows(objectName, id, n) + ' a sees ' + visible(a, objectName, id) + ' b sees ' + visible(b, objectName, id));
        } catch (Exception e) { out.add('manual ' + e.getTypeName() + ' ' + e.getMessage()); }
        rec.put('OwnerId', b.Id);
        update rec;
        out.add('owner b ' + rows(objectName, id, n) + ' a sees ' + visible(a, objectName, id) + ' b sees ' + visible(b, objectName, id));
        delete rec;
        out.add('deleted ' + rows(objectName, id, n));
        undelete rec;
        out.add('undeleted ' + rows(objectName, id, n) + ' b sees ' + visible(b, objectName, id));
        return String.join(out, ' | ');
    }

    @IsTest static void accountRows() { Assert.fail(observe('Account', new Account(Name = 'Ss Acme'), true)); }
    @IsTest static void opportunityRows() { Assert.fail(observe('Opportunity', new Opportunity(Name = 'Ss Opp', StageName = 'Prospecting', CloseDate = Date.today()), false)); }
    @IsTest static void caseRows() { Assert.fail(observe('Case', new Case(Subject = 'Ss Case'), false)); }

    @IsTest static void contactRows() {
        Account acc = new Account(Name = 'Ss Parent');
        insert acc;
        Contact c = new Contact(LastName = 'Ss', AccountId = acc.Id);
        insert c;
        Assert.fail('contact ' + rows('Contact', c.Id, new Map<Id, String>()));
    }
}
