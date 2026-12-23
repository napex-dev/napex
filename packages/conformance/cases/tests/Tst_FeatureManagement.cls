@IsTest
private class Tst_FeatureManagement {
    static User newUser(String last) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        return new User(
            LastName = last,
            Alias = 'fm' + last.left(3),
            Email = last + '@example.com',
            Username = last + '.fm@example.com.sbx',
            ProfileId = p.Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    @IsTest
    static void runningUserHasItFromItsPermissionSet() {
        System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
        System.assertEquals(false, FeatureManagement.checkPermission('Sb_Unknown'));
        System.assertEquals(false, FeatureManagement.checkPermission(null));
    }

    @IsTest
    static void aNewUserHasNone() {
        User u = newUser('Plain');
        insert u;
        System.runAs(u) {
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Perm'));
        }
        System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
    }

    @IsTest
    static void assigningThePermissionSetGrantsIt() {
        User u = newUser('Granted');
        insert u;
        PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance'];
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id);
        System.runAs(u) {
            System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Unknown'));
        }
    }

    @IsTest
    static void aPermissionSetGrantedAfterwardsCounts() {
        User u = newUser('Later');
        insert u;
        PermissionSet ps = new PermissionSet(Name = 'Sb_Fm_Later', Label = 'Sb Fm Later');
        insert ps;
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id);
        Id cp = [SELECT Id FROM CustomPermission WHERE DeveloperName = 'Sb_Perm'].Id;
        System.runAs(u) {
            System.assertEquals(false, FeatureManagement.checkPermission('Sb_Perm'));
        }
        insert new SetupEntityAccess(ParentId = ps.Id, SetupEntityId = cp);
        System.runAs(u) {
            System.assertEquals(true, FeatureManagement.checkPermission('Sb_Perm'));
        }
    }
}
