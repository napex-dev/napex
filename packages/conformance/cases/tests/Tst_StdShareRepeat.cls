// variant: private-defaults
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// A second manual share row for the same record and user, on Account, Opportunity, Case and Lead when their default access is Private (Lead: Read), the owner as the user of a manual row, and the Id prefix of a share row.
// Observations are reported through Assert.fail.
@IsTest
private class Tst_StdShareRepeat {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sr' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sr@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static SObject share(String objectName, Id parent, Id who, String level) {
        SObject s = Schema.getGlobalDescribe().get(objectName + 'Share').newSObject();
        s.put(objectName + 'Id', parent);
        s.put('UserOrGroupId', who);
        s.put(objectName + 'AccessLevel', level);
        if (objectName == 'Account') { s.put('OpportunityAccessLevel', 'None'); s.put('CaseAccessLevel', 'None'); }
        return s;
    }

    static List<SObject> manual(String objectName, Id parent) {
        return Database.query('SELECT Id, ' + objectName + 'AccessLevel FROM ' + objectName + 'Share WHERE ' + objectName + 'Id = :parent AND RowCause = \'Manual\'');
    }

    static String levels(String objectName, Id parent) {
        List<String> out = new List<String>();
        for (SObject s : manual(objectName, parent)) out.add((String) s.get(objectName + 'AccessLevel'));
        out.sort();
        return String.valueOf(out);
    }

    static String one(String objectName, SObject row, List<Id> ids) {
        Database.SaveResult r = Database.insert(row, false);
        if (!r.isSuccess()) return r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage();
        ids.add(r.getId());
        return 'ok';
    }

    static String pair(String objectName, Id parent, Id who, String first, String second) {
        List<Id> ids = new List<Id>();
        String a = one(objectName, share(objectName, parent, who, first), ids);
        String b = one(objectName, share(objectName, parent, who, second), ids);
        String out = first + ',' + second + ': ' + a + ', ' + b + (ids.size() == 2 ? ' same id ' + (ids[0] == ids[1]) : '') + ' rows ' + levels(objectName, parent);
        delete manual(objectName, parent);
        return out;
    }

    static String observe(String objectName, SObject rec, List<String> pairs) {
        User a = mk('sr' + objectName.left(2).toLowerCase());
        insert rec;
        List<String> out = new List<String>();
        for (String p : pairs) out.add(pair(objectName, rec.Id, a.Id, p.substringBefore('>'), p.substringAfter('>')));
        List<SObject> both = new List<SObject>{ share(objectName, rec.Id, a.Id, pairs[0].substringBefore('>')), share(objectName, rec.Id, a.Id, pairs[0].substringAfter('>')) };
        List<String> batch = new List<String>();
        Set<Id> ids = new Set<Id>();
        for (Database.SaveResult r : Database.insert(both, false)) {
            if (r.isSuccess()) ids.add(r.getId());
            batch.add(r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage());
        }
        out.add('one statement ' + batch + ' ids ' + ids.size() + ' rows ' + levels(objectName, rec.Id));
        delete manual(objectName, rec.Id);
        List<Id> mine = new List<Id>();
        out.add('to owner ' + one(objectName, share(objectName, rec.Id, UserInfo.getUserId(), 'Edit'), mine) + ' rows ' + levels(objectName, rec.Id));
        SObject owner = Database.query('SELECT Id FROM ' + objectName + 'Share WHERE ' + objectName + 'Id = \'' + rec.Id + '\' AND RowCause = \'Owner\'')[0];
        String prefix = String.valueOf(owner.Id).left(3);
        out.add('prefix ' + prefix + ' describe ' + owner.getSObjectType().getDescribe().getKeyPrefix());
        return String.join(out, ' | ');
    }

    @IsTest static void account() { Assert.fail(observe('Account', new Account(Name = 'Sr Acme'), new List<String>{ 'Read>Edit', 'Edit>Read', 'Read>Read' })); }
    @IsTest static void opportunity() { Assert.fail(observe('Opportunity', new Opportunity(Name = 'Sr Opp', StageName = 'Prospecting', CloseDate = Date.today()), new List<String>{ 'Read>Edit', 'Edit>Read', 'Read>Read' })); }
    @IsTest static void caseShare() { Assert.fail(observe('Case', new Case(Subject = 'Sr Case'), new List<String>{ 'Read>Edit', 'Edit>Read', 'Read>Read' })); }
    @IsTest static void lead() { Assert.fail(observe('Lead', new Lead(LastName = 'Sr', Company = 'Sr Co'), new List<String>{ 'Edit>Edit', 'Edit>Read' })); }
}
