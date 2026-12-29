// variant: packaged
// A profile loses a packaged field when its FieldPermissions row is updated (npe03, installed for all users).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_PackageFieldAccess {
    static final String FIELD = 'npe03__Recurring_Donation__c.npe03__Installment_Period__c';

    static String access(String objectName, String fieldName) {
        Schema.DescribeFieldResult f = Schema.getGlobalDescribe().get(objectName).getDescribe().fields.getMap().get(fieldName).getDescribe();
        String out = fieldName + ' accessible ' + f.isAccessible() + ' updateable ' + f.isUpdateable();
        try {
            Database.query('SELECT ' + fieldName + ' FROM ' + objectName + ' WITH USER_MODE');
            out += ' user mode ok';
        } catch (Exception e) {
            out += ' user mode ' + e.getTypeName();
        }
        return out;
    }

    static String access() {
        return access('npe03__Recurring_Donation__c', 'npe03__Installment_Period__c') + ', ' + access('Contact', 'npe01__Private__c');
    }

    static void revoke(String profile) {
        for (FieldPermissions row : [SELECT Id, PermissionsRead, PermissionsEdit FROM FieldPermissions WHERE Parent.Profile.Name = :profile AND Field IN (:FIELD, 'Contact.npe01__Private__c')]) {
            row.PermissionsRead = false;
            row.PermissionsEdit = false;
            update as system row;
        }
    }

    @IsTest
    static void standardUser() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User'];
        User u = new User(LastName = 'Pkg', Alias = 'sbpkg', Email = 'sbpkg@example.com', Username = 'sbpkg.fa@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        List<String> out = new List<String>();
        System.runAs(u) { out.add('before ' + access()); }
        System.runAs(new User(Id = UserInfo.getUserId())) { revoke('Standard User'); }
        System.runAs(u) { out.add('after ' + access()); }
        Assert.fail(String.join(out, '; '));
    }

    @IsTest
    static void administrator() {
        List<String> out = new List<String>();
        out.add('before ' + access());
        revoke('System Administrator');
        System.runAs(new User(Id = UserInfo.getUserId())) { out.add('run as ' + access()); }
        Assert.fail(String.join(out, '; '));
    }

    @IsTest
    static void insertedRow() {
        PermissionSet ps = new PermissionSet(Name = 'Sb_PkgField', Label = 'Sb PkgField');
        insert ps;
        insert new FieldPermissions(ParentId = ps.Id, SobjectType = 'npe03__Recurring_Donation__c', Field = FIELD, PermissionsRead = true);
        FieldPermissions row = [SELECT Field, PermissionsRead, PermissionsEdit FROM FieldPermissions WHERE ParentId = :ps.Id];
        Assert.fail(row.Field + ' ' + row.PermissionsRead + ' ' + row.PermissionsEdit);
    }
}
