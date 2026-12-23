/** All of a UserRecordAccess row, MaxAccessLevel included, for a user who is not an administrator: own records, another's, with and without the object permissions. */
@IsTest
private class Tst_RecordAccessLevels {
    static User made(String alias) {
        User u = new User(Alias = alias, Email = alias + '@example.com', LastName = alias, Username = alias + '@sandbar-ura.example.com',
            EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', TimeZoneSidKey = 'GMT',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id);
        insert u;
        return u;
    }

    static String rows(User u, List<Id> ids) {
        Map<Id, UserRecordAccess> byId = new Map<Id, UserRecordAccess>();
        for (UserRecordAccess a : [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess, HasTransferAccess, HasAllAccess, MaxAccessLevel FROM UserRecordAccess WHERE UserId = :u.Id AND RecordId IN :ids]) {
            byId.put(a.RecordId, a);
        }
        List<String> out = new List<String>();
        for (Id i : ids) {
            UserRecordAccess a = byId.get(i);
            out.add(i.getSObjectType() + ' ' + (a.HasReadAccess ? 'r' : '-') + (a.HasEditAccess ? 'e' : '-') + (a.HasDeleteAccess ? 'd' : '-') + (a.HasTransferAccess ? 't' : '-') + (a.HasAllAccess ? 'a' : '-') + ' ' + a.MaxAccessLevel);
        }
        return String.join(out, ' | ');
    }

    static List<Id> records(Id owner) {
        Account a = new Account(Name = 'sb ura', OwnerId = owner);
        insert a;
        Contact c = new Contact(LastName = 'sb ura', AccountId = a.Id, OwnerId = owner);
        insert c;
        Sb_Parent__c p = new Sb_Parent__c(Name = 'sb ura', OwnerId = owner);
        insert p;
        Sb_Private__c q = new Sb_Private__c(Name = 'sb ura', OwnerId = owner);
        insert q;
        return new List<Id>{ a.Id, c.Id, p.Id, q.Id };
    }

    @IsTest
    static void own() {
        User u = made('sburao');
        List<Id> ids = records(u.Id);
        String out;
        System.runAs(u) { out = rows(u, ids); }
        Assert.fail(out);
    }

    @IsTest
    static void anothers() {
        List<Id> ids = records(UserInfo.getUserId());
        User u = made('sburan');
        String out;
        System.runAs(u) { out = rows(u, ids); }
        Assert.fail(out);
    }

    static void assign(User u, String setName) {
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = :setName].Id);
        }
    }

    /** Own records of objects the user may edit but not delete, and records of an object the user only reads. */
    @IsTest
    static void withoutDeletePermission() {
        User u = made('sburad');
        assign(u, 'Sb_ObjOnly');
        Sb_Parent__c p = new Sb_Parent__c(Name = 'sb ura', OwnerId = u.Id);
        insert p;
        Case k = new Case(Subject = 'sb ura', OwnerId = u.Id);
        insert k;
        Campaign m = new Campaign(Name = 'sb ura');
        insert m;
        String out;
        System.runAs(u) { out = rows(u, new List<Id>{ p.Id, k.Id, m.Id }); }
        Assert.fail(out);
    }

    @IsTest
    static void modifyAll() {
        List<Id> ids = records(UserInfo.getUserId());
        User u = made('sburam');
        assign(u, 'Sb_ShareModAll');
        String out;
        System.runAs(u) { out = rows(u, new List<Id>{ ids[3] }); }
        Assert.fail(out);
    }

    @IsTest
    static void anothersWithObjectPermissions() {
        List<Id> ids = records(UserInfo.getUserId());
        User u = made('sburap');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_NpspAccess'].Id);
        }
        String out;
        System.runAs(u) { out = rows(u, ids); }
        Assert.fail(out);
    }
}
