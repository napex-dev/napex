// variant: private-defaults
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the share rows of a Lead when its default access is Read (Public Read Only; Case and Opportunity cannot be Read while Account is Private).
// The owner row, what another user sees and may change, and manual shares of Lead. Observations are reported through Assert.fail.
@IsTest
private class Tst_StdShareRead {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sd' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sd@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String rows(Id parent, Map<Id, String> names) {
        List<String> out = new List<String>();
        for (LeadShare s : [SELECT RowCause, UserOrGroupId, LeadAccessLevel FROM LeadShare WHERE LeadId = :parent ORDER BY RowCause, UserOrGroupId]) {
            out.add(s.RowCause + '/' + (names.containsKey(s.UserOrGroupId) ? names.get(s.UserOrGroupId) : (s.UserOrGroupId == UserInfo.getUserId() ? 'me' : 'other')) + ' ' + s.LeadAccessLevel);
        }
        return String.valueOf(out);
    }

    static String access(User u, Id id) {
        String s = '';
        System.runAs(u) {
            Integer n = [SELECT COUNT() FROM Lead WHERE Id = :id];
            String a = 'none';
            for (UserRecordAccess r : [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess FROM UserRecordAccess WHERE UserId = :u.Id AND RecordId = :id]) a = '' + r.HasReadAccess + '/' + r.HasEditAccess + '/' + r.HasDeleteAccess;
            String edit;
            try { update new Lead(Id = id, Company = 'Changed'); edit = 'ok'; } catch (Exception e) { edit = e.getTypeName() + ' ' + e.getMessage(); }
            String del;
            try { delete new Lead(Id = id); del = 'ok'; } catch (Exception e) { del = e.getTypeName() + ' ' + e.getMessage(); }
            s = 'sees ' + n + ' access ' + a + ' edit ' + edit + ' delete ' + del;
        }
        return s.replaceAll('[a-zA-Z0-9]{15,18}', '<id>');
    }

    @IsTest static void leadRead() {
        User a = mk('sda'); User b = mk('sdb');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Lead l = new Lead(LastName = 'Sd', Company = 'Sd Co');
        insert l;
        List<String> out = new List<String>{ 'insert ' + rows(l.Id, n), 'other user: ' + access(a, l.Id) };
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void manualLeadShares() {
        User a = mk('sdc');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a' };
        Lead l = new Lead(LastName = 'Sd', Company = 'Sd Co');
        insert l;
        List<String> out = new List<String>();
        for (String level : new List<String>{ 'Read', 'Edit', 'All' }) {
            try {
                insert new LeadShare(LeadId = l.Id, UserOrGroupId = a.Id, LeadAccessLevel = level);
                out.add(level + ' ok ' + rows(l.Id, n));
                delete [SELECT Id FROM LeadShare WHERE LeadId = :l.Id AND RowCause = 'Manual'];
            } catch (Exception e) { out.add(level + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        insert new LeadShare(LeadId = l.Id, UserOrGroupId = a.Id, LeadAccessLevel = 'Edit');
        out.add('with edit share: ' + access(a, l.Id));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void leadOwnerChange() {
        User a = mk('sdd'); User b = mk('sde');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Lead l = new Lead(LastName = 'Sd', Company = 'Sd Co');
        insert l;
        insert new LeadShare(LeadId = l.Id, UserOrGroupId = a.Id, LeadAccessLevel = 'Edit');
        List<String> out = new List<String>{ 'before ' + rows(l.Id, n) };
        l.OwnerId = b.Id;
        update l;
        out.add('owner b ' + rows(l.Id, n));
        delete l;
        out.add('deleted ' + rows(l.Id, n));
        undelete l;
        out.add('undeleted ' + rows(l.Id, n));
        Assert.fail(String.join(out, ' | '));
    }
}
