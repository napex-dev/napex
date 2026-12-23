// What a user without the permissions may read and write inside runAs, by the API version of the class that holds the statement.
// Minimum Access has no grant on Sb_Parent__c or Sb_Private__c; Sb_ObjOnly grants Sb_Parent__c without State__c.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ApiVersionAccess {
    static User made(String profileName, String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Api', Alias = alias, Email = alias + '@example.com', Username = alias + '.api@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static Id parent() {
        insert new Account(Name = 'seeded', Industry = 'Banking');
        Sb_Parent__c p = new Sb_Parent__c(Name = 'seeded', State__c = 'Open');
        insert p;
        return p.Id;
    }

    static Id hidden() {
        Sb_Private__c p = new Sb_Private__c(Name = 'hidden');
        insert p;
        return p.Id;
    }

    @IsTest
    static void noAccessAt53() {
        Id parentId = parent();
        Id privateId = hidden();
        String out;
        System.runAs(made('Minimum Access - Salesforce', 'sbapi1')) { out = Sb_Api53.observe(parentId, privateId); }
        Assert.fail(out);
    }

    @IsTest
    static void objectWithoutFieldAt53() {
        Id parentId = parent();
        Id privateId = hidden();
        User u = made('Minimum Access - Salesforce', 'sbapi2');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        String out;
        System.runAs(u) { out = Sb_Api53.observe(parentId, privateId); }
        Assert.fail(out);
    }

    @IsTest
    static void explicitAccessAt53() {
        Id parentId = parent();
        String out;
        System.runAs(made('Minimum Access - Salesforce', 'sbapi8')) { out = Sb_Api53.explicit(parentId); }
        Assert.fail(out);
    }

    @IsTest
    static void explicitFieldAt53() {
        Id parentId = parent();
        User u = made('Minimum Access - Salesforce', 'sbapi9');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        String out;
        System.runAs(u) { out = Sb_Api53.explicit(parentId); }
        Assert.fail(out);
    }

    @IsTest
    static void deletesAt53() {
        Id first = parent();
        Id second = parent();
        String out;
        System.runAs(made('Minimum Access - Salesforce', 'sbapia')) { out = Sb_Api53.deletes(first, second); }
        Assert.fail(out);
    }

    @IsTest
    static void deletesWithPermissionAt53() {
        Id first = parent();
        Id second = parent();
        User u = made('Standard User', 'sbapib');
        String out;
        System.runAs(u) { out = Sb_Api53.deletes(first, second); }
        Assert.fail(out);
    }

    @IsTest
    static void deletesWithCustomPermissionAt53() {
        Id first = parent();
        Id second = parent();
        User u = made('Standard User', 'sbapic');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_NpspAccess'].Id);
        }
        String out;
        System.runAs(u) { out = Sb_Api53.deletes(first, second); }
        Assert.fail(out);
    }

    @IsTest
    static void noAccessAt66() {
        Id parentId = parent();
        hidden();
        String out;
        System.runAs(made('Minimum Access - Salesforce', 'sbapi3')) { out = Sb_Api66.observe(parentId); }
        Assert.fail(out);
    }

    @IsTest
    static void noAccessAt67() {
        Id parentId = parent();
        hidden();
        String out;
        System.runAs(made('Minimum Access - Salesforce', 'sbapi4')) { out = Sb_Api67.observe(parentId); }
        Assert.fail(out);
    }

    @IsTest
    static void sharing() {
        hidden();
        List<String> out = new List<String>();
        System.runAs(made('Minimum Access - Salesforce', 'sbapi5')) {
            out.add('from test: ' + Sb_Api53.sharing());
            out.add('through 67: ' + Sb_Api67.via53());
        }
        Assert.fail(String.join(out, ' | '));
    }

    // The mode of a statement inside runAs by the class that holds it, outside of any test-class statement: a 53 class without sharing and its user-mode check.
    @IsTest
    static void plainInTestClass() {
        Id parentId = parent();
        List<String> out = new List<String>();
        System.runAs(made('Minimum Access - Salesforce', 'sbapi6')) {
            try { out.add('query ' + [SELECT State__c FROM Sb_Parent__c WHERE Id = :parentId].size()); } catch (Exception e) { out.add(e.getTypeName()); }
            out.add(Sb_Api53.observe(parentId, parentId).substringBefore(' | 2 '));
        }
        Assert.fail(String.join(out, ' | '));
    }
}
