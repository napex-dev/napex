// What a user keeps of a custom field after a grant, a revoke or a rolled back change inside a runAs block, and in the next one. Each method has a user of its own.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_OwnFieldGrant {
    static List<String> out = new List<String>();

    static void see(String label) {
        Schema.DescribeFieldResult f = Sb_Parent__c.Tier__c.getDescribe();
        String line = label + ' ' + f.isAccessible() + ' ' + f.isUpdateable();
        try {
            Database.query('SELECT Tier__c FROM Sb_Parent__c WITH USER_MODE');
            line += ' query ok';
        } catch (Exception e) {
            line += ' ' + e.getTypeName();
        }
        out.add(line);
    }

    static User newUser(String name) {
        return newUser(name, 'System Administrator');
    }

    static User newUser(String name, String profileName) {
        Id profile = [SELECT Id FROM Profile WHERE Name = :profileName].Id;
        User u = new User(LastName = 'Sbo', Alias = 'sbog', Email = 'sbo@example.com', Username = name + '@own-field-grant.example.com.sbx', ProfileId = profile, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static Id newSet(String name) {
        PermissionSet made = new PermissionSet(Name = 'Sbo_' + name, Label = 'Sbo ' + name);
        insert as system made;
        return made.Id;
    }

    static FieldPermissions row(Id parent, Boolean edit) {
        return new FieldPermissions(ParentId = parent, SobjectType = 'Sb_Parent__c', Field = 'Sb_Parent__c.Tier__c', PermissionsRead = true, PermissionsEdit = edit);
    }

    static PermissionSetAssignment assignment(Id permissionSet, User u) {
        return new PermissionSetAssignment(PermissionSetId = permissionSet, AssigneeId = u.Id);
    }

    static void revoke(FieldPermissions held) {
        update as system new FieldPermissions(Id = held.Id, PermissionsRead = false, PermissionsEdit = false);
    }

    static void nextRunAs(User u) {
        System.runAs(u) { see('next run as'); }
        Assert.fail(String.join(out, '; '));
    }

    static void inserted(Boolean readFirst, String name) {
        User u = newUser(name);
        Id made = newSet(name);
        insert as system assignment(made, u);
        System.runAs(u) {
            if (readFirst) see('before');
            insert as system row(made, true);
            see('after');
        }
        nextRunAs(u);
    }

    static void assigned(Boolean readFirst, String name) {
        User u = newUser(name);
        Id made = newSet(name);
        insert as system row(made, true);
        System.runAs(u) {
            if (readFirst) see('before');
            insert as system assignment(made, u);
            see('after');
        }
        nextRunAs(u);
    }

    static void revoked(Boolean readFirst, String how, String name) {
        User u = newUser(name);
        Id made = newSet(name);
        FieldPermissions held = row(made, true);
        insert as system held;
        PermissionSetAssignment given = assignment(made, u);
        insert as system given;
        System.runAs(u) {
            if (readFirst) see('before');
            if (how == 'update') revoke(held);
            if (how == 'delete row') delete as system held;
            if (how == 'unassign') delete as system given;
            see('after');
        }
        nextRunAs(u);
    }

    @IsTest static void insertedRow() { inserted(true, 'inserted'); }
    @IsTest static void insertedRowUnread() { inserted(false, 'insertedunread'); }
    @IsTest static void newAssignment() { assigned(true, 'assigned'); }
    @IsTest static void newAssignmentUnread() { assigned(false, 'assignedunread'); }
    @IsTest static void updatedRevoke() { revoked(true, 'update', 'updated'); }
    @IsTest static void updatedRevokeUnread() { revoked(false, 'update', 'updatedunread'); }
    @IsTest static void deletedRow() { revoked(true, 'delete row', 'deleted'); }
    @IsTest static void lostAssignment() { revoked(true, 'unassign', 'unassigned'); }
    @IsTest static void lostAssignmentUnread() { revoked(false, 'unassign', 'unassignedunread'); }

    @IsTest
    static void raisedRow() {
        User u = newUser('raised');
        Id made = newSet('raised');
        insert as system assignment(made, u);
        FieldPermissions held = row(made, false);
        insert as system held;
        System.runAs(u) {
            see('before');
            update as system new FieldPermissions(Id = held.Id, PermissionsRead = true, PermissionsEdit = true);
            see('after');
        }
        nextRunAs(u);
    }

    @IsTest
    static void rolledBackGrant() {
        User u = newUser('rolledgrant');
        Id made = newSet('rolledgrant');
        insert as system assignment(made, u);
        System.runAs(u) {
            see('before');
            Savepoint point = Database.setSavepoint();
            insert as system row(made, true);
            see('granted');
            Database.rollback(point);
            see('after');
        }
        nextRunAs(u);
    }

    @IsTest
    static void rolledBackInNewRunAs() {
        User u = newUser('rolledrunas');
        Id made = newSet('rolledrunas');
        FieldPermissions held = row(made, true);
        insert as system held;
        insert as system assignment(made, u);
        Savepoint point = Database.setSavepoint();
        revoke(held);
        System.runAs(u) {
            see('revoked');
            Database.rollback(point);
            see('after');
        }
        nextRunAs(u);
    }

    @IsTest
    static void nestedRunAs() {
        User u = newUser('nested');
        Id made = newSet('nested');
        FieldPermissions held = row(made, true);
        insert as system held;
        insert as system assignment(made, u);
        System.runAs(u) {
            see('before');
            revoke(held);
            System.runAs(u) { see('nested'); }
            see('after nested');
        }
        nextRunAs(u);
    }

    @IsTest
    static void raisedRowOfStandardUser() {
        User u = newUser('raisedstandard', 'Standard User');
        Id made = newSet('raisedstandard');
        insert as system new ObjectPermissions(ParentId = made, SobjectType = 'Sb_Parent__c', PermissionsRead = true, PermissionsCreate = true, PermissionsEdit = true);
        insert as system assignment(made, u);
        FieldPermissions held = row(made, false);
        insert as system held;
        System.runAs(u) {
            see('before');
            update as system new FieldPermissions(Id = held.Id, PermissionsRead = true, PermissionsEdit = true);
            see('after');
        }
        nextRunAs(u);
    }
}
