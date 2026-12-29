// What the share table of a record of a public read/write custom object holds: whether the owner has a row, what a manual row may give, and what an owner change, a delete and an
// undelete of the record do to it. Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ReadWriteShareRows {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Rw' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.rw@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN ('Sb_Conformance_Hist', 'Sb_Open')]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String rows(String stem, Id parent, Map<Id, String> names) {
        List<String> out = new List<String>();
        for (SObject s : Database.query('SELECT AccessLevel, RowCause, UserOrGroupId FROM ' + stem + '__Share WHERE ParentId = :parent ORDER BY RowCause, UserOrGroupId')) {
            Id who = (Id) s.get('UserOrGroupId');
            out.add(s.get('AccessLevel') + '/' + s.get('RowCause') + '/' + (names.containsKey(who) ? names.get(who) : (who == UserInfo.getUserId() ? 'me' : 'other')));
        }
        return String.valueOf(out);
    }

    static String share(String stem, Id parent, Id who, String level) {
        SObject row = Schema.getGlobalDescribe().get(stem + '__Share').newSObject();
        row.put('ParentId', parent);
        row.put('UserOrGroupId', who);
        row.put('AccessLevel', level);
        Database.SaveResult r = Database.insert(row, false);
        return r.isSuccess() ? 'true' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields();
    }

    static void run(String stem) {
        User a = mk('rwa'); User b = mk('rwb');
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Id grp = [SELECT Id FROM Group WHERE Type = 'Organization' LIMIT 1].Id;
        SObject r = Schema.getGlobalDescribe().get(stem + '__c').newSObject();
        r.put('Name', 'rw');
        insert r;
        List<String> out = new List<String>{ 'insert ' + rows(stem, r.Id, n) };
        out.add('user Read ' + share(stem, r.Id, a.Id, 'Read'));
        out.add('user Edit ' + share(stem, r.Id, a.Id, 'Edit'));
        out.add('group Read ' + share(stem, r.Id, grp, 'Read'));
        out.add('group All ' + share(stem, r.Id, grp, 'All'));
        out.add('owner ' + share(stem, r.Id, UserInfo.getUserId(), 'Read'));
        n.put(grp, 'all');
        out.add('rows ' + rows(stem, r.Id, n));
        r.put('OwnerId', b.Id);
        update r;
        out.add('owner changed ' + rows(stem, r.Id, n));
        delete r;
        out.add('deleted ' + rows(stem, r.Id, n));
        undelete r;
        out.add('undeleted ' + rows(stem, r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void reasonRowsAndUpdatesThatKeepTheOwner() {
        User b = mk('rwb');
        Id grp = [SELECT Id FROM Group WHERE Type = 'Organization' LIMIT 1].Id;
        Map<Id, String> n = new Map<Id, String>{ b.Id => 'b', grp => 'all' };
        Sb_Filt__c r = new Sb_Filt__c(Name = 'rw');
        insert r;
        List<String> out = new List<String>{ 'insert ' + rows('Sb_Filt', r.Id, n) };
        insert new List<Sb_Filt__Share>{
            new Sb_Filt__Share(ParentId = r.Id, UserOrGroupId = grp, AccessLevel = 'Read'),
            new Sb_Filt__Share(ParentId = r.Id, UserOrGroupId = grp, AccessLevel = 'Edit', RowCause = 'Sb_FiltReason__c')
        };
        out.add('rows ' + rows('Sb_Filt', r.Id, n));
        r.Name = 'renamed';
        update r;
        out.add('renamed ' + rows('Sb_Filt', r.Id, n));
        r.OwnerId = UserInfo.getUserId();
        update r;
        out.add('same owner ' + rows('Sb_Filt', r.Id, n));
        delete r;
        out.add('deleted ' + rows('Sb_Filt', r.Id, n));
        undelete r;
        out.add('undeleted ' + rows('Sb_Filt', r.Id, n));
        r.OwnerId = b.Id;
        update r;
        out.add('owner changed ' + rows('Sb_Filt', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void readOnlyOutside() {
        User a = mk('rwa'); User b = mk('rwb');
        Id grp = [SELECT Id FROM Group WHERE Type = 'Organization' LIMIT 1].Id;
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b', grp => 'all' };
        Sb_OpenRead__c r = new Sb_OpenRead__c(Name = 'rw');
        insert r;
        List<String> out = new List<String>{ 'insert ' + rows('Sb_OpenRead', r.Id, n) };
        out.add('user Read ' + share('Sb_OpenRead', r.Id, a.Id, 'Read'));
        out.add('group Read ' + share('Sb_OpenRead', r.Id, grp, 'Read'));
        out.add('group Edit ' + share('Sb_OpenRead', r.Id, grp, 'Edit'));
        insert new Sb_OpenRead__Share(ParentId = r.Id, UserOrGroupId = grp, AccessLevel = 'Edit', RowCause = 'Sb_OpenReadReason__c');
        out.add('rows ' + rows('Sb_OpenRead', r.Id, n));
        r.Name = 'renamed';
        update r;
        out.add('renamed ' + rows('Sb_OpenRead', r.Id, n));
        r.OwnerId = b.Id;
        update r;
        out.add('owner changed ' + rows('Sb_OpenRead', r.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void privateOutside() {
        run('Sb_Hist');
    }

    @IsTest static void openOutside() {
        run('Sb_Open');
    }
}
