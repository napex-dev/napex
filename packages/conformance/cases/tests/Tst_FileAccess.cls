// Who may read, rename and delete a file: another user's, a shared one, one published to a record, and an administrator's reach (docs/explanation/design/access.md). Classes Sb_FileWith, Sb_FileWithout, Sb_FileOld are in tests/classes.
// Each read is the counts of ContentVersion, ContentDocument and ContentDocumentLink with no mode, in user mode and in system mode. Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FileAccess {
    static User mk(String alias, String profileName, Id roleId, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Fi' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.file@example.com.sbx', ProfileId = p.Id, UserRoleId = roleId, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN :sets]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static ContentVersion file(String title, Id location) {
        ContentVersion v = new ContentVersion(Title = title, PathOnClient = title + '.txt', VersionData = Blob.valueOf(title), FirstPublishLocationId = location);
        insert v;
        return [SELECT Id, ContentDocumentId FROM ContentVersion WHERE Id = :v.Id];
    }

    static String reads(String label, ContentVersion v) {
        return label + ' with ' + Sb_FileWith.read(v.Id, v.ContentDocumentId) + ' / without ' + Sb_FileWithout.read(v.Id, v.ContentDocumentId) + ' / api66 ' + Sb_FileOld.read(v.Id, v.ContentDocumentId);
    }

    static String erases(String label, Id id) {
        List<String> out = new List<String>();
        for (String mode : new List<String>{ 'plain', 'user', 'system' }) {
            out.add(mode + ': with ' + Sb_FileWith.erase(id, mode) + ' / without ' + Sb_FileWithout.erase(id, mode) + ' / api66 ' + Sb_FileOld.erase(id, mode));
        }
        return label + ' ' + String.join(out, ' ; ');
    }

    static String renames(String label, Id id) {
        List<String> out = new List<String>();
        for (String mode : new List<String>{ 'plain', 'user', 'system' }) {
            out.add(mode + ': with ' + Sb_FileWith.rename(id, mode) + ' / without ' + Sb_FileWithout.rename(id, mode) + ' / api66 ' + Sb_FileOld.rename(id, mode));
        }
        return label + ' ' + String.join(out, ' ; ');
    }

    static void report(List<String> out) {
        String told = String.join(out, ' | ').replaceAll('\\b(?=[a-zA-Z]*[0-9])[a-zA-Z0-9]{15}([a-zA-Z0-9]{3})?\\b', '<id>');
        told = told.replace('System.DmlException Delete failed. First exception on row 0 with id <id>; first error: ', 'DEL ').replace('System.DmlException Update failed. First exception on row 0 with id <id>; first error: ', 'UPD ');
        told = told.replace('You do not have the level of access necessary to perform the operation you requested. Please contact the owner of the record or your administrator if access is necessary.', 'NOLEVEL');
        told = told.replace('INSUFFICIENT_ACCESS_OR_READONLY, insufficient access rights on object id: []', 'IAOR').replace('INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY, insufficient access rights on cross-reference id: <id>: []', 'CROSSREF');
        Assert.fail(told.replace('System.TypeException DML operation DELETE not allowed on ContentVersion', 'NODELETE'));
    }

    static String publish(String label, Id location) {
        Savepoint sp = Database.setSavepoint();
        String out = 'ok';
        try {
            insert new ContentVersion(Title = 'p', PathOnClient = 'p.txt', VersionData = Blob.valueOf('p'), FirstPublishLocationId = location);
        } catch (Exception e) {
            out = e.getTypeName() + ' ' + e.getMessage();
        }
        Database.rollback(sp);
        return label + ' ' + out;
    }

    static String link(Id documentId, Id entity, String shareType) {
        try {
            insert new ContentDocumentLink(ContentDocumentId = documentId, LinkedEntityId = entity, ShareType = shareType, Visibility = 'AllUsers');
            return 'linked';
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void stranger() {
        ContentVersion f = file('stranger', null);
        User u = mk('fis1', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add(reads('1 read', f));
            out.add('2 test class plain ' + [SELECT COUNT() FROM ContentVersion WHERE Id = :f.Id] + ' every version ' + [SELECT COUNT() FROM ContentVersion] + ' every document ' + [SELECT COUNT() FROM ContentDocument] + ' links of the owner ' + [SELECT COUNT() FROM ContentDocumentLink WHERE LinkedEntityId = :UserInfo.getUserId() AND ContentDocumentId = :f.ContentDocumentId]);
            out.add(erases('3 delete document', f.ContentDocumentId));
            out.add(erases('4 delete version', f.Id));
            out.add(renames('5 rename document', f.ContentDocumentId));
            out.add(renames('6 rename version', f.Id));
        }
        out.add('7 left ' + [SELECT COUNT() FROM ContentDocument WHERE Id = :f.ContentDocumentId]);
        report(out);
    }

    @IsTest
    static void viewer() {
        ContentVersion f = file('viewer', null);
        User u = mk('fiv1', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        out.add('0 ' + link(f.ContentDocumentId, u.Id, 'V'));
        System.runAs(u) {
            out.add(reads('1 read', f));
            out.add(erases('2 delete document', f.ContentDocumentId));
            out.add(erases('3 delete version', f.Id));
            out.add(renames('4 rename document', f.ContentDocumentId));
            out.add(renames('5 rename version', f.Id));
        }
        report(out);
    }

    @IsTest
    static void collaborator() {
        ContentVersion c = file('collaborator', null);
        ContentVersion i = file('inferred', null);
        User u = mk('fic1', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        out.add('0 C ' + link(c.ContentDocumentId, u.Id, 'C') + ' I ' + link(i.ContentDocumentId, u.Id, 'I'));
        System.runAs(u) {
            out.add(reads('1 read C', c));
            out.add(erases('2 delete C document', c.ContentDocumentId));
            out.add(renames('3 rename C document', c.ContentDocumentId));
            out.add(renames('4 rename C version', c.Id));
            out.add(reads('5 read I', i));
            out.add(erases('6 delete I document', i.ContentDocumentId));
            out.add(renames('7 rename I document', i.ContentDocumentId));
        }
        report(out);
    }

    @IsTest
    static void publishedToAccount() {
        Account a = new Account(Name = 'FiAccount');
        insert a;
        ContentVersion f = file('account', a.Id);
        User u = mk('fia1', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        out.add(publish('publish to another user', u.Id));
        System.runAs(u) {
            out.add('0 account seen ' + [SELECT COUNT() FROM Account WHERE Id = :a.Id WITH USER_MODE]);
            out.add(reads('1 read', f));
            out.add(erases('2 delete document', f.ContentDocumentId));
            out.add(renames('3 rename document', f.ContentDocumentId));
            out.add(publish('4 user publishes to the account', a.Id));
            out.add(publish('5 user publishes to themselves', u.Id));
        }
        report(out);
    }

    @IsTest
    static void publishedToPrivateRecord() {
        Sb_Private__c p = new Sb_Private__c(Name = 'FiPrivate');
        insert p;
        ContentVersion f = file('record', p.Id);
        User u = mk('fip1', 'Standard User', null, new List<String>{ 'Sb_Sharing' });
        User without = mk('fip2', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        System.runAs(without) {
            out.add(reads('0a read without the object', f));
        }
        System.runAs(u) {
            out.add('0 record seen ' + [SELECT COUNT() FROM Sb_Private__c WHERE Id = :p.Id]);
            out.add(reads('1 read unseen', f));
            out.add(erases('2 delete document unseen', f.ContentDocumentId));
            out.add(publish('2b user publishes to the unseen record', p.Id));
        }
        insert new Sb_Private__Share(ParentId = p.Id, UserOrGroupId = u.Id, AccessLevel = 'Read');
        System.runAs(u) {
            out.add('3 record seen ' + [SELECT COUNT() FROM Sb_Private__c WHERE Id = :p.Id]);
            out.add(reads('4 read seen', f));
            out.add(erases('5 delete document seen', f.ContentDocumentId));
            out.add(renames('6 rename document seen', f.ContentDocumentId));
        }
        report(out);
    }

    @IsTest
    static void publishedToOrganization() {
        ContentVersion f = file('organization', null);
        User u = mk('fio1', 'Standard User', null, new List<String>());
        List<String> out = new List<String>();
        out.add('0 ' + link(f.ContentDocumentId, UserInfo.getOrganizationId(), 'V'));
        System.runAs(u) {
            out.add(reads('1 read', f));
            out.add(erases('2 delete document', f.ContentDocumentId));
            out.add(renames('3 rename document', f.ContentDocumentId));
        }
        report(out);
    }

    @IsTest
    static void ownerAndAbove() {
        UserRole top = new UserRole(Name = 'FiTop');
        UserRole low;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert top;
            low = new UserRole(Name = 'FiLow', ParentRoleId = top.Id);
            insert low;
        }
        User u = mk('fiw1', 'Standard User', low.Id, new List<String>());
        User m = mk('fiw2', 'Standard User', top.Id, new List<String>());
        ContentVersion f;
        List<String> out = new List<String>();
        System.runAs(u) {
            f = file('own', null);
            out.add(reads('1 owner read', f));
            out.add(erases('2 owner delete document', f.ContentDocumentId));
            out.add(erases('3 owner delete version', f.Id));
        }
        System.runAs(m) {
            out.add(reads('4 above read', f));
            out.add(erases('5 above delete document', f.ContentDocumentId));
        }
        report(out);
    }

    @IsTest
    static void administrators() {
        User u = mk('fid1', 'Standard User', null, new List<String>());
        User admin = mk('fid2', 'System Administrator', null, new List<String>());
        ContentVersion f;
        System.runAs(u) {
            f = file('of a user', null);
        }
        List<String> out = new List<String>();
        out.add(reads('1 test user read', f));
        out.add(erases('2 test user delete document', f.ContentDocumentId));
        out.add(renames('3 test user rename document', f.ContentDocumentId));
        System.runAs(admin) {
            out.add(reads('4 other admin read', f));
            out.add(erases('5 other admin delete document', f.ContentDocumentId));
            out.add(erases('6 other admin delete version', f.Id));
            out.add(renames('7 other admin rename document', f.ContentDocumentId));
        }
        report(out);
    }

    @IsTest
    static void viewAllData() {
        ContentVersion f = file('for view all', null);
        User u = mk('fie1', 'Standard User', null, new List<String>{ 'Sb_ShareViewAllData' });
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add(reads('1 read', f));
            out.add(erases('2 delete document', f.ContentDocumentId));
            out.add(renames('3 rename document', f.ContentDocumentId));
        }
        report(out);
    }
}
