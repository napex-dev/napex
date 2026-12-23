@IsTest
private class Tst_SetupRowsGroups {
    static User newUser(String last) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        return new User(
            LastName = last,
            Alias = 'sg' + last.left(3),
            Email = last + '@example.com',
            Username = last + '.sg@example.com.sbx',
            ProfileId = p.Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    // The way a data factory grants a group: find it by DeveloperName, calculate it, assign it.
    static void assignGroup(List<User> users, String developerName) {
        Id groupId = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = :developerName LIMIT 1].Id;
        Test.calculatePermissionSetGroup(groupId);
        List<PermissionSetAssignment> assignments = new List<PermissionSetAssignment>();
        for (User u : users) assignments.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = groupId));
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert assignments;
        }
    }

    @IsTest
    static void theGroupIsVisibleToATest() {
        PermissionSetGroup g = [SELECT Id, DeveloperName, MasterLabel FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'];
        System.assertEquals('0PG', String.valueOf(g.Id).substring(0, 3));
        System.assertEquals('Sb Group', g.MasterLabel);
        System.assertEquals(1, [SELECT COUNT() FROM PermissionSetGroupComponent WHERE PermissionSetGroupId = :g.Id]);
        System.assertEquals(
            1,
            [SELECT COUNT() FROM PermissionSetGroupComponent WHERE PermissionSet.Name = 'Sb_Conformance' AND PermissionSetGroup.DeveloperName = 'Sb_Group']
        );
    }

    @IsTest
    static void unknownGroupFindsNoRow() {
        System.assertEquals(0, [SELECT COUNT() FROM PermissionSetGroup WHERE DeveloperName = 'Sb_No_Such_Group']);
        try {
            Id missing = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_No_Such_Group' LIMIT 1].Id;
            System.assert(false, 'no exception');
        } catch (QueryException e) {
            System.assertEquals('List has no rows for assignment to SObject', e.getMessage());
        }
    }

    @IsTest
    static void calculateThenAssignGrantsTheGroupsPermissions() {
        User u = newUser('Grouped');
        insert u;
        System.runAs(u) {
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Perm'));
        }
        assignGroup(new List<User>{ u }, 'Sb_Group');
        System.assertEquals(1, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroup.DeveloperName = 'Sb_Group']);
        System.assertEquals(1, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSet.Type = 'Group']);
        System.runAs(u) {
            System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Unknown'));
        }
    }

    @IsTest
    static void everyUserOfAListGetsTheGroup() {
        List<User> users = new List<User>{ newUser('GroupedOne'), newUser('GroupedTwo'), newUser('GroupedThree') };
        insert users;
        assignGroup(users, 'Sb_Group');
        System.assertEquals(3, [SELECT COUNT() FROM PermissionSetAssignment WHERE PermissionSetGroup.DeveloperName = 'Sb_Group' AND AssigneeId IN :users]);
        for (User u : users) {
            System.runAs(u) {
                System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
            }
        }
    }

    @IsTest
    static void deletingTheAssignmentTakesTheGrantAway() {
        User u = newUser('Ungrouped');
        insert u;
        assignGroup(new List<User>{ u }, 'Sb_Group');
        delete [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroupId != null];
        System.assertEquals(0, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSetGroupId != null]);
        System.runAs(u) {
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Perm'));
        }
    }

    @IsTest
    static void aGroupAssignmentDoesNotReachTheNextMethod() {
        System.assertEquals(0, [SELECT COUNT() FROM PermissionSetAssignment WHERE PermissionSetGroup.DeveloperName = 'Sb_Group']);
    }
}
