// What a user keeps of a custom field after a rolled back revoke, inside the runAs block and in the next one.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_OwnFieldRollback {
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

    @IsTest
    static void rolledBackRevoke() {
        User u = newUser('rolledrevoke');
        Id made = newSet('rolledrevoke');
        FieldPermissions held = row(made, true);
        insert as system held;
        insert as system assignment(made, u);
        System.runAs(u) {
            see('before');
            Savepoint point = Database.setSavepoint();
            revoke(held);
            Database.rollback(point);
            see('after');
        }
        nextRunAs(u);
    }
}
