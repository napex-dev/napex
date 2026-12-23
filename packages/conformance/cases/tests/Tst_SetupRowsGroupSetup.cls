@IsTest
private class Tst_SetupRowsGroupSetup {
    // A @TestSetup that grants a permission set group, as a data factory does, then methods that use the user.
    @TestSetup
    static void makeData() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(
            LastName = 'SetupGrouped',
            Alias = 'sgs',
            Email = 'setupgrouped@example.com',
            Username = 'setupgrouped.sg@example.com.sbx',
            ProfileId = p.Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            Id groupId = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group' LIMIT 1].Id;
            Test.calculatePermissionSetGroup(groupId);
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetGroupId = groupId);
        }
    }

    static User theUser() {
        return [SELECT Id FROM User WHERE LastName = 'SetupGrouped'];
    }

    @IsTest
    static void theAssignmentFromTheSetupIsThere() {
        System.assertEquals(1, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :theUser().Id AND PermissionSetGroup.DeveloperName = 'Sb_Group']);
    }

    @IsTest
    static void theGrantFromTheSetupWorks() {
        System.runAs(theUser()) {
            System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
        }
    }

    @IsTest
    static void aChangeInOneMethodIsRolledBack() {
        delete [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :theUser().Id AND PermissionSetGroupId != null];
        System.assertEquals(0, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :theUser().Id AND PermissionSetGroupId != null]);
    }

    @IsTest
    static void theNextMethodStillHasIt() {
        System.assertEquals(1, [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :theUser().Id AND PermissionSetGroupId != null]);
    }
}
