@IsTest
private class Tst_MixedDmlObjects {
    static String afterAccount(Id permissionSetId, String kind) {
        insert new Account(Name = 'mixed first');
        try {
            if (kind == 'PermissionSet') insert new PermissionSet(Label = 'Mixed One', Name = 'Mixed_One');
            if (kind == 'ObjectPermissions') insert new ObjectPermissions(ParentId = permissionSetId, SobjectType = 'Contact', PermissionsRead = true);
            if (kind == 'FieldPermissions') insert new FieldPermissions(ParentId = permissionSetId, SobjectType = 'Contact', Field = 'Contact.Email', PermissionsRead = true, PermissionsEdit = false);
            if (kind == 'Group') insert new Group(Name = 'Mixed Group', Type = 'Regular');
            if (kind == 'Queue') insert new Group(Name = 'Mixed Queue', Type = 'Queue');
            if (kind == 'UserRole') insert new UserRole(Name = 'Mixed Role');
            if (kind == 'CustomPermission') insert new Account(Name = 'second');
            return 'ok';
        } catch (DmlException e) {
            return e.getDmlStatusCode(0) + ': ' + e.getDmlMessage(0);
        }
    }

    static String beforeAccount(Id permissionSetId, String kind) {
        try {
            if (kind == 'PermissionSet') insert new PermissionSet(Label = 'Mixed Two', Name = 'Mixed_Two');
            if (kind == 'ObjectPermissions') insert new ObjectPermissions(ParentId = permissionSetId, SobjectType = 'Contact', PermissionsRead = true);
            if (kind == 'FieldPermissions') insert new FieldPermissions(ParentId = permissionSetId, SobjectType = 'Contact', Field = 'Contact.Email', PermissionsRead = true, PermissionsEdit = false);
            if (kind == 'Group') insert new Group(Name = 'Mixed Group B', Type = 'Regular');
            if (kind == 'Queue') insert new Group(Name = 'Mixed Queue B', Type = 'Queue');
            if (kind == 'UserRole') insert new UserRole(Name = 'Mixed Role B');
            insert new Account(Name = 'mixed after');
            return 'ok';
        } catch (DmlException e) {
            return e.getDmlStatusCode(0) + ': ' + e.getDmlMessage(0);
        }
    }

    static Id permissionSet() {
        PermissionSet ps = new PermissionSet(Label = 'Mixed Base', Name = 'Mixed_Base');
        insert ps;
        return ps.Id;
    }

    @IsTest static void permissionSetAfterAccount() { System.assertEquals('x', afterAccount(null, 'PermissionSet')); }
    @IsTest static void objectPermissionsAfterAccount() {
        Id ps = [SELECT Id FROM PermissionSet WHERE IsOwnedByProfile = false LIMIT 1].Id;
        System.assertEquals('x', afterAccount(ps, 'ObjectPermissions'));
    }
    @IsTest static void fieldPermissionsAfterAccount() {
        Id ps = [SELECT Id FROM PermissionSet WHERE IsOwnedByProfile = false LIMIT 1].Id;
        System.assertEquals('x', afterAccount(ps, 'FieldPermissions'));
    }
    @IsTest static void groupAfterAccount() { System.assertEquals('x', afterAccount(null, 'Group')); }
    @IsTest static void queueAfterAccount() { System.assertEquals('x', afterAccount(null, 'Queue')); }
    @IsTest static void roleAfterAccount() { System.assertEquals('x', afterAccount(null, 'UserRole')); }
    @IsTest static void permissionSetBeforeAccount() { System.assertEquals('x', beforeAccount(null, 'PermissionSet')); }
    @IsTest static void objectPermissionsBeforeAccount() {
        Id ps = [SELECT Id FROM PermissionSet WHERE IsOwnedByProfile = false LIMIT 1].Id;
        System.assertEquals('x', beforeAccount(ps, 'ObjectPermissions'));
    }
    @IsTest static void fieldPermissionsBeforeAccount() {
        Id ps = [SELECT Id FROM PermissionSet WHERE IsOwnedByProfile = false LIMIT 1].Id;
        System.assertEquals('x', beforeAccount(ps, 'FieldPermissions'));
    }
    @IsTest static void queueBeforeAccount() { System.assertEquals('x', beforeAccount(null, 'Queue')); }

    @IsTest static void setupThenRunAsData() {
        insert new PermissionSet(Label = 'Mixed Three', Name = 'Mixed_Three');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new Account(Name = 'inside runAs');
        }
        System.assertEquals('x', 'ran');
    }
}
