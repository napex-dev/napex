// What the running user keeps of a custom field once a test takes its field permissions away, in the same context and in a new runAs.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_OwnFieldRevoke {
    static String access() {
        Schema.DescribeFieldResult f = Sb_Parent__c.Tier__c.getDescribe();
        String out = f.isAccessible() + ' ' + f.isUpdateable();
        try {
            Database.query('SELECT Tier__c FROM Sb_Parent__c WITH USER_MODE');
            out += ' query ok';
        } catch (Exception e) {
            out += ' ' + e.getTypeName();
        }
        return out;
    }

    static void grant(Boolean allowed) {
        for (FieldPermissions row : [SELECT Id FROM FieldPermissions WHERE Field = 'Sb_Parent__c.Tier__c' AND ParentId IN (SELECT PermissionSetId FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId())]) {
            row.PermissionsRead = allowed;
            row.PermissionsEdit = allowed;
            update as system row;
        }
    }

    static User self() {
        return new User(Id = UserInfo.getUserId());
    }

    @IsTest
    static void readBeforeRevoke() {
        List<String> out = new List<String>();
        out.add('before ' + access());
        grant(false);
        out.add('after ' + access());
        System.runAs(self()) { out.add('run as ' + access()); }
        out.add('after run as ' + access());
        Assert.fail(String.join(out, '; '));
    }

    @IsTest
    static void unreadBeforeRevoke() {
        List<String> out = new List<String>();
        grant(false);
        out.add('after ' + access());
        Assert.fail(String.join(out, '; '));
    }

    @IsTest
    static void revokeInsideRunAs() {
        List<String> out = new List<String>();
        System.runAs(self()) {
            out.add('before ' + access());
            grant(false);
            out.add('after ' + access());
        }
        System.runAs(self()) { out.add('next run as ' + access()); }
        Assert.fail(String.join(out, '; '));
    }
}
