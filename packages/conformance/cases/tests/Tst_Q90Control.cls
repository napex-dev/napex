@IsTest
private class Tst_Q90Control {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static User limited(String suffix, String objectName, String fieldName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Lim' + suffix, Alias = 'lim' + suffix, Email = 'lim' + suffix + '@example.com', Username = 'lim' + suffix + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Europe/Paris', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        PermissionSet ps = new PermissionSet(Name = 'Q90_' + suffix, Label = 'Q90 ' + suffix);
        insert ps;
        insert new ObjectPermissions(ParentId = ps.Id, SobjectType = objectName, PermissionsRead = true);
        if (fieldName != null) {
            insert new FieldPermissions(ParentId = ps.Id, SobjectType = objectName, Field = objectName + '.' + fieldName, PermissionsRead = true);
        }
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id);
        return u;
    }

    static String tried(String query, String mode) {
        try {
            List<SObject> rows = mode == 'user' ? Database.query(query, AccessLevel.USER_MODE) : Database.query(query);
            return 'rows ' + rows.size();
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    static void both(Id assignee, String name) {
        PermissionSet ps = new PermissionSet(Name = 'Q90Both', Label = 'Q90 both');
        insert ps;
        insert new ObjectPermissions(ParentId = ps.Id, SobjectType = name, PermissionsRead = true);
        insert new PermissionSetAssignment(AssigneeId = assignee, PermissionSetId = ps.Id);
    }

    @IsTest
    static void controls() {
        User u = limited('co', 'Sb_Pick__c', 'Other__c');
        both(u.Id, 'Sb_Nest__c');
        User v = limited('cp', 'Sb_Pick__c', 'Note__c');
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('both readable ' + tried('SELECT Id, Other__c, Other__r.Name FROM Sb_Pick__c', 'user'));
        }
        System.runAs(v) {
            out.add('text field ' + tried('SELECT Id, Note__c FROM Sb_Pick__c', 'user'));
            out.add('ungranted lookup ' + tried('SELECT Id, Other__r.Name FROM Sb_Pick__c', 'user'));
        }
        show(out);
    }
}
