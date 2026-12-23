// What a user sees of a record whose share rows change: a manual and an Apex-managed share, then an owner change, a delete and an undelete, read by a query in a class
// with and without sharing, a count, and UserRecordAccess (cases tests/Tst_ShareRows, Tst_Sharing). Observations are reported through Assert.fail.
@IsTest
private class Tst_ShareAccess {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sa' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sa@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Sharing']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    // What the user sees of the record: a query with sharing, a query without, the access the platform says, as read/edit/delete.
    static String seen(User u, Id id) {
        String s;
        System.runAs(u) {
            String access = 'none';
            for (UserRecordAccess a : [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess FROM UserRecordAccess WHERE UserId = :u.Id AND RecordId = :id]) access = '' + a.HasReadAccess + '/' + a.HasEditAccess + '/' + a.HasDeleteAccess;
            s = 'with ' + Sb_ShWith.byId(id) + ' without ' + Sb_ShWithout.byId(id) + ' access ' + access;
        }
        return s;
    }

    @IsTest static void manualAndApexRows() {
        User a = mk('saa'); User b = mk('sab'); User c = mk('sac');
        Sb_Private__c r = new Sb_Private__c(Name = 'p');
        insert r;
        List<String> out = new List<String>{ 'before a ' + seen(a, r.Id) + ' b ' + seen(b, r.Id) };
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = a.Id, AccessLevel = 'Edit');
        insert new Sb_Private__Share(ParentId = r.Id, UserOrGroupId = b.Id, AccessLevel = 'Read', RowCause = 'Sb_Reason__c');
        out.add('shared a ' + seen(a, r.Id) + ' b ' + seen(b, r.Id));
        r.OwnerId = c.Id;
        update r;
        out.add('owner c: a ' + seen(a, r.Id) + ' b ' + seen(b, r.Id) + ' c ' + seen(c, r.Id));
        delete r;
        out.add('deleted: b ' + seen(b, r.Id) + ' c ' + seen(c, r.Id));
        undelete r;
        out.add('undeleted: b ' + seen(b, r.Id) + ' c ' + seen(c, r.Id));
        Assert.fail(String.join(out, ' | '));
    }
}
