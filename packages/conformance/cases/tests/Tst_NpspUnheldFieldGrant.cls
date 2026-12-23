// A permission set that grants a standard field adds to what a user may do with it and takes nothing from a Standard User, whether the user holds the set or not.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_NpspUnheldFieldGrant {
    static PermissionSet setWith(String name) {
        PermissionSet ps = new PermissionSet(Name = name, Label = name);
        insert ps;
        insert new List<FieldPermissions>{
            new FieldPermissions(ParentId = ps.Id, SobjectType = 'Contact', Field = 'Contact.Email', PermissionsRead = true, PermissionsEdit = false),
            new FieldPermissions(ParentId = ps.Id, SobjectType = 'Account', Field = 'Account.Industry', PermissionsRead = true, PermissionsEdit = false)
        };
        return ps;
    }

    static User standardUser(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User'];
        User u = new User(LastName = 'UnheldGrant', Alias = alias, Email = alias + '@example.com', Username = alias + '.unheld@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        insert u;
        return u;
    }

    static String access(SObjectField field) {
        Schema.DescribeFieldResult d = field.getDescribe();
        return 'r' + (d.isAccessible() ? 1 : 0) + ' u' + (d.isUpdateable() ? 1 : 0);
    }

    @IsTest
    static void unheld() {
        User u = standardUser('sbuf1');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            setWith('Sb_UnheldFields');
        }
        String seen;
        System.runAs(u) {
            seen = 'email ' + access(Contact.Email) + ' industry ' + access(Account.Industry) + ' phone ' + access(Contact.Phone);
        }
        Assert.fail(seen);
    }

    @IsTest
    static void held() {
        User u = standardUser('sbuf2');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = setWith('Sb_HeldFields').Id);
        }
        String seen;
        System.runAs(u) {
            seen = 'email ' + access(Contact.Email) + ' industry ' + access(Account.Industry) + ' phone ' + access(Contact.Phone);
        }
        Assert.fail(seen);
    }
}
