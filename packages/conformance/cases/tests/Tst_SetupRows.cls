@IsTest
private class Tst_SetupRows {
    static User newUser(String last, Id roleId, Boolean active) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        return new User(
            LastName = last,
            Alias = 'sr' + last.left(3),
            Email = last + '@example.com',
            Username = last + '.sr@example.com.sbx',
            ProfileId = p.Id,
            UserRoleId = roleId,
            IsActive = active,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    @IsTest
    static void aRoleInsertedInATestHasItsGroups() {
        UserRole r = new UserRole(Name = 'Sb Test Role', DeveloperName = 'Sb_Test_Role');
        insert r;
        System.assertEquals(1, [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id AND Type = 'Role']);
        System.assertEquals(1, [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id AND Type = 'RoleAndSubordinates']);
        Group g = [SELECT Id, RelatedId, Type, DeveloperName FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1];
        System.assertEquals('Sb_Test_Role', g.DeveloperName);
        System.assertEquals(r.Id, g.RelatedId);
        System.assertEquals('00G', String.valueOf(g.Id).substring(0, 3));
    }

    @IsTest
    static void aRoleGroupDoesNotReachTheNextMethod() {
        System.assertEquals(0, [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Test_Role']);
    }

    // A group of users and roles, read back as the users it covers: direct members, role members, the inactive and the outside.
    @IsTest
    static void usersOfAGroupThroughTheirRole() {
        List<User> users;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            UserRole role = new UserRole(Name = 'Sb Cover Role', DeveloperName = 'Sb_Cover_Role');
            insert role;
            users = new List<User>{
                newUser('Direct', null, true),
                newUser('ByRole', role.Id, true),
                newUser('Inactive', null, false),
                newUser('Outside', null, true)
            };
            insert users;
            Group g = new Group(Name = 'Sb Cover', DeveloperName = 'Sb_Cover', Type = 'Regular');
            insert g;
            Id roleGroup = [SELECT Id FROM Group WHERE RelatedId = :role.Id AND Type = 'Role' LIMIT 1].Id;
            insert new List<GroupMember>{
                new GroupMember(GroupId = g.Id, UserOrGroupId = users[0].Id),
                new GroupMember(GroupId = g.Id, UserOrGroupId = roleGroup),
                new GroupMember(GroupId = g.Id, UserOrGroupId = users[2].Id)
            };
        }
        Set<Id> userIds = new Set<Id>();
        Set<Id> groupIds = new Set<Id>();
        for (GroupMember gm : [SELECT UserOrGroupId FROM GroupMember WHERE Group.DeveloperName = 'Sb_Cover' AND Group.Type = 'Regular']) {
            if (gm.UserOrGroupId.getSObjectType() == User.SObjectType) {
                userIds.add(gm.UserOrGroupId);
            } else {
                groupIds.add(gm.UserOrGroupId);
            }
        }
        System.assertEquals(2, userIds.size());
        System.assertEquals(1, groupIds.size());
        Set<Id> roleIds = new Set<Id>();
        for (Group g : [SELECT RelatedId FROM Group WHERE Id IN :groupIds AND Type = 'Role' WITH SYSTEM_MODE]) roleIds.add(g.RelatedId);
        System.assertEquals(1, roleIds.size());
        Set<Id> covered = new Set<Id>();
        for (User u : [SELECT Id FROM User WHERE IsActive = TRUE AND (Id IN :userIds OR UserRoleId IN :roleIds)]) covered.add(u.Id);
        System.assertEquals(2, covered.size());
        System.assert(covered.contains(users[0].Id));
        System.assert(covered.contains(users[1].Id));
        System.assert(!covered.contains(users[2].Id));
        System.assert(!covered.contains(users[3].Id));
    }
}
