// Permission set groups, a muting permission set, required fields, View All Data and permission set assignments made and removed inside a test, for Minimum Access users.
// Sb_ObjOnly: Sb_Parent__c create, read, edit with Tier__c editable and Score__c read only. Sb_GroupPlain holds it; Sb_GroupMuted holds it and Sb_Mute, which mutes Tier__c's read, Sb_Parent__c's edit...
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_PermissionSetKinds {
    static User plain(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        return new User(LastName = 'Psk', Alias = alias, Email = alias + '@example.com', Username = alias + '.psk@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
    }

    static User withSet(String alias, String setName) {
        User u = plain(alias);
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = :setName].Id);
        }
        return u;
    }

    static User withGroup(String alias, String groupName) {
        User u = plain(alias);
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = :groupName].Id);
        }
        return u;
    }

    static String flags() {
        List<String> out = new List<String>();
        Schema.DescribeSObjectResult d = Sb_Parent__c.SObjectType.getDescribe();
        out.add('object ' + d.isAccessible() + '/' + d.isCreateable() + '/' + d.isUpdateable() + '/' + d.isDeletable());
        for (Schema.SObjectField f : new List<Schema.SObjectField>{ Sb_Parent__c.Tier__c, Sb_Parent__c.Score__c, Sb_Parent__c.Active__c }) {
            Schema.DescribeFieldResult r = f.getDescribe();
            out.add(r.getName() + ' ' + r.isAccessible() + '/' + r.isCreateable() + '/' + r.isUpdateable());
        }
        for (String soql : new List<String>{ 'SELECT Id, Tier__c FROM Sb_Parent__c', 'SELECT Id, Score__c FROM Sb_Parent__c', 'SELECT Id, Active__c FROM Sb_Parent__c' }) {
            try { out.add(soql.substringAfter('Id, ').substringBefore(' ') + ' query ' + Database.query(soql, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(soql.substringAfter('Id, ').substringBefore(' ') + ' query ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        try { insert as user new Sb_Parent__c(Name = 'n', Tier__c = 't'); out.add('insert tier ok'); } catch (Exception e) { out.add('insert tier ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { insert as user new Sb_Parent__c(Name = 'n'); out.add('insert name ok'); } catch (Exception e) { out.add('insert name ' + e.getTypeName() + ' ' + e.getMessage()); }
        List<Sb_Parent__c> rows = [SELECT Id, Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c WITH SYSTEM_MODE LIMIT 1];
        if (!rows.isEmpty()) {
            try { SObjectAccessDecision s = Security.stripInaccessible(AccessType.READABLE, rows); out.add('strip readable removed ' + s.getRemovedFields()); } catch (Exception e) { out.add('strip readable ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { SObjectAccessDecision s = Security.stripInaccessible(AccessType.UPDATABLE, rows); out.add('strip updatable removed ' + s.getRemovedFields()); } catch (Exception e) { out.add('strip updatable ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        return String.join(out, ', ');
    }

    @IsTest static void permissionSetItself() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = withSet('psk1', 'Sb_ObjOnly');
        String s;
        System.runAs(u) { s = flags(); }
        Assert.fail(s);
    }

    @IsTest static void permissionSetGroup() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = withGroup('psk2', 'Sb_GroupPlain');
        String s;
        System.runAs(u) { s = flags(); }
        Assert.fail(s);
    }

    @IsTest static void mutedGroup() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = withGroup('psk3', 'Sb_GroupMuted');
        String s;
        System.runAs(u) { s = flags(); }
        Assert.fail(s);
    }

    @IsTest static void requiredFieldAndOptional() {
        User u = withSet('psk4', 'Sb_ChildAccess');
        List<String> out = new List<String>();
        System.runAs(u) {
            for (Schema.SObjectField f : new List<Schema.SObjectField>{ Sb_Rule__c.Req__c, Sb_Rule__c.ReqPick__c, Sb_Rule__c.Kind__c, Sb_Rule__c.Rate__c }) {
                Schema.DescribeFieldResult r = f.getDescribe();
                out.add(r.getName() + ' ' + r.isAccessible() + '/' + r.isCreateable() + '/' + r.isUpdateable() + ' nillable ' + r.isNillable());
            }
            for (String field : new List<String>{ 'Req__c', 'ReqPick__c', 'Kind__c', 'Rate__c' }) {
                try { out.add(field + ' query ' + Database.query('SELECT Id, ' + field + ' FROM Sb_Rule__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(field + ' query ' + e.getTypeName() + ' ' + e.getMessage()); }
            }
            Sb_Rule__c r = new Sb_Rule__c(Req__c = 'x', ReqPick__c = 'a', Kind__c = 'k', Rate__c = 1);
            try { SObjectAccessDecision s = Security.stripInaccessible(AccessType.CREATABLE, new List<Sb_Rule__c>{ r }); out.add('strip creatable removed ' + s.getRemovedFields()); } catch (Exception e) { out.add('strip creatable ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void viewAllData() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = withSet('psk5', 'Sb_ShareViewAllData');
        List<String> out = new List<String>();
        System.runAs(u) {
            Schema.DescribeSObjectResult d = Sb_Parent__c.SObjectType.getDescribe();
            out.add('object ' + d.isAccessible() + '/' + d.isCreateable());
            out.add('Active ' + Sb_Parent__c.Active__c.getDescribe().isAccessible() + ' Name ' + Sb_Parent__c.Name.getDescribe().isAccessible());
            try { out.add('query ' + Database.query('SELECT Id, Active__c FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('query ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('account ' + Database.query('SELECT Id FROM Account', AccessLevel.USER_MODE).size() + ' type ' + Account.Type.getDescribe().isAccessible()); } catch (Exception e) { out.add('account ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    // Sb_GroupMutedViewAll: Sb_ShareViewAllData with a muting set that mutes the user permission View All Data (and what depends on it).
    @IsTest static void viewAllDataMuted() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        List<String> out = new List<String>();
        User u = withGroup('psk7', 'Sb_GroupMutedViewAll');
        System.runAs(u) {
            out.add('parent ' + Sb_Parent__c.SObjectType.getDescribe().isAccessible() + ' account ' + Account.SObjectType.getDescribe().isAccessible() + ' private ' + Sb_Private__c.SObjectType.getDescribe().isAccessible());
            try { out.add('account query ' + Database.query('SELECT Id FROM Account', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('account query ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('parent query ' + Database.query('SELECT Id FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('parent query ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('private query ' + Database.query('SELECT Id FROM Sb_Private__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('private query ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void assignmentMadeAndRemovedInTest() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = plain('psk6');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        List<String> out = new List<String>();
        System.runAs(u) { out.add('none: ' + flags()); }
        PermissionSetAssignment a = new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        System.runAs(new User(Id = UserInfo.getUserId())) { insert a; }
        System.runAs(u) { out.add('assigned: ' + flags()); }
        System.runAs(new User(Id = UserInfo.getUserId())) { delete a; }
        System.runAs(u) { out.add('removed: ' + flags()); }
        Assert.fail(String.join(out, ' | '));
    }
}
