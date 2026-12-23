// Sharing rules of source on Sb_Private__c: a criteria rule (Name starts with `rule`, Read to the group Sb_ShRuleTo) and an owner rule (owned by Sb_ShRuleFrom, Edit to Sb_ShRuleTo), docs/explanation/design/access.md.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SharingRules {
    static User mk(String alias, String member) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sr' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sr@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Sharing'].Id);
            if (member != null) insert new GroupMember(GroupId = [SELECT Id FROM Group WHERE DeveloperName = :member].Id, UserOrGroupId = u.Id);
        }
        return u;
    }

    static String names() {
        List<String> out = new List<String>();
        for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) out.add(s.Name);
        return String.valueOf(out);
    }

    @IsTest
    static void aboveTheGroup() {
        UserRole top = new UserRole(Name = 'ShrTop');
        UserRole low;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert top;
            low = new UserRole(Name = 'ShrLow', ParentRoleId = top.Id);
            insert low;
        }
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User to = new User(LastName = 'ShrTo', Alias = 'shr6', Email = 'shr6@example.com', Username = 'shr6.sr@example.com.sbx', ProfileId = p.Id, UserRoleId = low.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        User boss = new User(LastName = 'ShrBoss', Alias = 'shr7', Email = 'shr7@example.com', Username = 'shr7.sr@example.com.sbx', ProfileId = p.Id, UserRoleId = top.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        User source = new User(LastName = 'ShrSource', Alias = 'shr8', Email = 'shr8@example.com', Username = 'shr8.sr@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new List<User>{ to, boss, source };
            Id set1 = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Sharing'].Id;
            insert new List<PermissionSetAssignment>{ new PermissionSetAssignment(AssigneeId = to.Id, PermissionSetId = set1), new PermissionSetAssignment(AssigneeId = boss.Id, PermissionSetId = set1), new PermissionSetAssignment(AssigneeId = source.Id, PermissionSetId = set1) };
            insert new List<GroupMember>{ new GroupMember(GroupId = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_ShRuleTo'].Id, UserOrGroupId = to.Id), new GroupMember(GroupId = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_ShRuleFrom'].Id, UserOrGroupId = source.Id) };
        }
        List<String> out = new List<String>();
        System.runAs(source) { insert new Sb_Private__c(Name = 'by source'); }
        System.runAs(to) { out.add('1 to (in the target group) sees ' + names()); }
        System.runAs(boss) { out.add('2 boss (above to) sees ' + names()); }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void criteriaProbe() {
        User to = mk('shr4', 'Sb_ShRuleTo');
        User none = mk('shr5', null);
        List<String> out = new List<String>();
        System.runAs(none) { insert new Sb_Private__c(Name = 'rule by none'); }
        Sb_Private__c viaAdmin = new Sb_Private__c(Name = 'rule owned by none', OwnerId = none.Id);
        insert viaAdmin;
        System.runAs(to) { out.add('1 to sees ' + names()); }
        viaAdmin.Name = 'rule renamed';
        update viaAdmin;
        System.runAs(to) { out.add('2 to after update sees ' + names()); }
        Test.startTest();
        System.runAs(none) { insert new Sb_Private__c(Name = 'rule in test'); }
        Test.stopTest();
        System.runAs(to) { out.add('3 to after stopTest sees ' + names()); }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void rules() {
        User to = mk('shr1', 'Sb_ShRuleTo');
        User source = mk('shr2', 'Sb_ShRuleFrom');
        User none = mk('shr3', null);
        Sb_Private__c named = new Sb_Private__c(Name = 'rule one');
        Sb_Private__c upper = new Sb_Private__c(Name = 'Rule two');
        Sb_Private__c other = new Sb_Private__c(Name = 'other');
        insert new List<Sb_Private__c>{ named, upper, other };
        List<String> out = new List<String>();
        System.runAs(source) {
            Sb_Private__c owned = new Sb_Private__c(Name = 'owned by from');
            insert owned;
        }
        System.runAs(to) {
            out.add('1 to sees ' + names() + ' with ' + Sb_ShWith.count());
            out.add('2 to update criteria record ' + Sb_ShWith.change(named.Id) + ' | other ' + Sb_ShWith.change(other.Id));
            Sb_Private__c owned = [SELECT Id FROM Sb_Private__c WHERE Name = 'owned by from'];
            out.add('3 to update owner-rule record ' + Sb_ShWith.change(owned.Id));
        }
        System.runAs(none) { out.add('4 none sees ' + names()); }
        System.runAs(source) { out.add('5 owner-group member sees ' + names()); }
        named.Name = 'no longer';
        update named;
        System.runAs(to) { out.add('6 to after rename sees ' + names()); }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }
}
