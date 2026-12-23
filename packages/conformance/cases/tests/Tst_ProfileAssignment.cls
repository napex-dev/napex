// A user is assigned the permission set of their profile when they are saved: code asks the assignments of a user the test made whether that user is an administrator.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ProfileAssignment {
    static User made(String profileName, String name) {
        Id profileId = [SELECT Id FROM Profile WHERE Name = :profileName].Id;
        return new User(Alias = 'sbpa', Email = name + '@sb.example.com', EmailEncodingKey = 'UTF-8', LastName = name, LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', ProfileId = profileId, TimeZoneSidKey = 'GMT', Username = name + '.' + UserInfo.getOrganizationId() + '@sb-profile-assignment.example.com');
    }

    static String assigned(Id userId) {
        List<String> out = new List<String>();
        for (PermissionSetAssignment a : [SELECT IsActive, PermissionSet.IsOwnedByProfile, PermissionSet.Profile.Name FROM PermissionSetAssignment WHERE AssigneeId = :userId]) {
            out.add(a.PermissionSet.Profile.Name + ' owned ' + a.PermissionSet.IsOwnedByProfile + ' active ' + a.IsActive);
        }
        out.sort();
        return String.join(out, ', ');
    }

    static Integer admins(List<User> users) {
        return [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId IN :users AND PermissionSetId IN (SELECT Id FROM PermissionSet WHERE PermissionsCustomizeApplication = TRUE AND PermissionsModifyAllData = TRUE AND PermissionsAuthorApex = TRUE)];
    }

    @IsTest
    static void inserted() {
        List<String> out = new List<String>();
        User a = made('System Administrator', 'sbadmin');
        User s = made('Standard User', 'sbstandard');
        insert new List<User>{ a, s };
        out.add('1 admin ' + assigned(a.Id));
        out.add('2 standard ' + assigned(s.Id));
        out.add('3 admins ' + admins(new List<User>{ a, s }));
        a.ProfileId = s.ProfileId;
        update a;
        out.add('4 after change ' + assigned(a.Id));
        a.IsActive = false;
        update a;
        out.add('5 after deactivation ' + assigned(a.Id));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void unsavedRunAs() {
        List<String> out = new List<String>();
        User a = made('System Administrator', 'sbrunas');
        System.runAs(a) {
            out.add('1 has id ' + (UserInfo.getUserId() != null) + ' same ' + (UserInfo.getUserId() == a.Id));
            out.add('2 assigned ' + assigned(UserInfo.getUserId()));
            out.add('3 admins ' + admins(new List<User>{ new User(Id = UserInfo.getUserId()) }));
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void profileChanged() {
        User a = made('System Administrator', 'sbchanged');
        insert a;
        Id before = [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :a.Id].Id;
        a.ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id;
        update a;
        List<PermissionSetAssignment> after = [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :a.Id];
        Assert.fail('rows ' + after.size() + ' same row ' + (after[0].Id == before) + ' admins ' + admins(new List<User>{ a }));
    }

    @IsTest
    static void rolledBack() {
        User a = made('Standard User', 'sbrolled');
        Savepoint sp = Database.setSavepoint();
        insert a;
        Id userId = a.Id;
        Database.rollback(sp);
        Assert.fail('assigned after rollback [' + assigned(userId) + ']');
    }
}
