// variant: packaged
// What the administrator keeps of a packaged field once a test takes it from their profile's row, in the same context and in runAs.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_PackageFieldAccessAdmin {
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
    static void administrator() {
        List<String> out = new List<String>();
        out.add('before ' + access());
        revoke('System Administrator');
        out.add('after ' + access());
        System.runAs(new User(Id = UserInfo.getUserId())) { out.add('run as ' + access()); }
        Assert.fail(String.join(out, '; '));
    }
}
