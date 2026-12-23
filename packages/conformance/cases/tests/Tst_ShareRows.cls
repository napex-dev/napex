// What the share table of a record holds: the owner row of custom and standard objects, what a delete and an undelete of the record do to its rows, and what an owner change does to
// manual and Apex-managed rows. Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ShareRows {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sr' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sr@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN ('Sb_Sharing', 'Sb_Conformance_Readonly')]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    // The rows of a record, as AccessLevel/RowCause/who, who being an alias or me (the running user).
    static String rows(String shareObject, Id parent, Map<Id, String> names) {
        String level = shareObject.endsWith('__Share') ? 'AccessLevel' : shareObject.replace('Share', '') + 'AccessLevel';
        String parentField = shareObject.endsWith('__Share') ? 'ParentId' : shareObject.replace('Share', '') + 'Id';
        List<String> out = new List<String>();
        try {
            for (SObject s : Database.query('SELECT ' + level + ', RowCause, UserOrGroupId FROM ' + shareObject + ' WHERE ' + parentField + ' = :parent ORDER BY RowCause, UserOrGroupId')) {
                Id who = (Id) s.get('UserOrGroupId');
                out.add(s.get(level) + '/' + s.get('RowCause') + '/' + (names.containsKey(who) ? names.get(who) : (who == UserInfo.getUserId() ? 'me' : 'other')));
            }
        } catch (Exception e) {
            out.add(e.getTypeName() + ' ' + e.getMessage());
        }
        return String.valueOf(out);
    }

    @IsTest static void readOwnerRowAndDelete() {
        Sb_Readonly__c r = new Sb_Readonly__c(Name = 'r');
        insert r;
        Map<Id, String> n = new Map<Id, String>();
        List<String> out = new List<String>{ 'insert ' + rows('Sb_Readonly__Share', r.Id, n) };
        delete r;
        out.add('deleted ' + rows('Sb_Readonly__Share', r.Id, n));
        undelete r;
        out.add('undeleted ' + rows('Sb_Readonly__Share', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void privateRowsAndDelete() {
        User a = mk('sra'); User b = mk('srb');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Sb_Private__c r = new Sb_Private__c(Name = 'p');
        insert r;
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = a.Id, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = b.Id, AccessLevel = 'Edit', RowCause = 'Sb_Reason__c');
        List<String> out = new List<String>{ 'insert ' + rows('Sb_Private__Share', r.Id, n) };
        delete r;
        out.add('deleted ' + rows('Sb_Private__Share', r.Id, n));
        undelete r;
        out.add('undeleted ' + rows('Sb_Private__Share', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void privateOwnerChange() {
        User a = mk('src'); User b = mk('srd'); User c = mk('sre');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b', c.Id => 'c' };
        Sb_Private__c r = new Sb_Private__c(Name = 'p');
        insert r;
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = a.Id, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = b.Id, AccessLevel = 'Edit', RowCause = 'Sb_Reason__c');
        List<String> out = new List<String>{ 'before ' + rows('Sb_Private__Share', r.Id, n) };
        r.OwnerId = c.Id;
        update r;
        out.add('after owner c ' + rows('Sb_Private__Share', r.Id, n));
        r.OwnerId = UserInfo.getUserId();
        update r;
        out.add('back to me ' + rows('Sb_Private__Share', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void readOwnerChange() {
        User a = mk('srf'); User b = mk('srg');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Sb_Readonly__c r = new Sb_Readonly__c(Name = 'r');
        insert r;
        insert new Sb_Readonly__Share(ParentId = r.Id, UserOrGroupId = a.Id, AccessLevel = 'Edit');
        List<String> out = new List<String>{ 'before ' + rows('Sb_Readonly__Share', r.Id, n) };
        r.OwnerId = b.Id;
        update r;
        out.add('after owner b ' + rows('Sb_Readonly__Share', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void accountRows() {
        User a = mk('srh'); User b = mk('sri');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Account acc = new Account(Name = 'Sr Acme');
        insert acc;
        List<String> out = new List<String>{ 'insert ' + rows('AccountShare', acc.Id, n) };
        acc.OwnerId = b.Id;
        update acc;
        out.add('after owner b ' + rows('AccountShare', acc.Id, n));
        delete acc;
        out.add('deleted ' + rows('AccountShare', acc.Id, n));
        undelete acc;
        out.add('undeleted ' + rows('AccountShare', acc.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void opportunityRows() {
        Opportunity o = new Opportunity(Name = 'Sr Opp', StageName = 'Prospecting', CloseDate = Date.today());
        insert o;
        Assert.fail('insert ' + rows('OpportunityShare', o.Id, new Map<Id, String>()));
    }

    @IsTest static void caseRows() {
        Case c = new Case(Subject = 'Sr Case');
        insert c;
        Assert.fail('insert ' + rows('CaseShare', c.Id, new Map<Id, String>()));
    }

    @IsTest static void leadRows() {
        Lead l = new Lead(LastName = 'Sr', Company = 'Sr Co');
        insert l;
        Assert.fail('insert ' + rows('LeadShare', l.Id, new Map<Id, String>()));
    }
}
