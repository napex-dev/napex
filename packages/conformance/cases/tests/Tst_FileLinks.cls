// Who may share a file, add a version to it and change or delete its links; and what a link to a deleted record gives. Classes Sb_LinkWith, Sb_LinkWithout, Sb_LinkOld are in tests/classes.
// Each operation runs plain, in user mode and in system mode from each class, and the results are grouped. Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FileLinks {
    static User mk(String alias, String profileName, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Fl' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.link@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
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

    static Id linkOf(ContentVersion v, Id entity) {
        return [SELECT Id FROM ContentDocumentLink WHERE ContentDocumentId = :v.ContentDocumentId AND LinkedEntityId = :entity].Id;
    }

    static void share(ContentVersion v, Id entity, String shareType) {
        insert new ContentDocumentLink(ContentDocumentId = v.ContentDocumentId, LinkedEntityId = entity, ShareType = shareType, Visibility = 'AllUsers');
    }

    static List<String> out = new List<String>();

    static void each(String label, String op, Id id, Id other, String value) {
        Map<String, List<String>> results = new Map<String, List<String>>();
        Savepoint sp = Database.setSavepoint();
        for (String mode : new List<String>{ 'plain', 'user', 'system' }) {
            List<String> got = new List<String>{
                Sb_LinkWith.attempt(sp, op, id, other, value, mode),
                Sb_LinkWithout.attempt(sp, op, id, other, value, mode),
                Sb_LinkOld.attempt(sp, op, id, other, value, mode)
            };
            List<String> names = new List<String>{ 'w', 'wo', '66' };
            for (Integer i = 0; i < 3; i++) {
                got[i] = named(named(got[i], id, op == 'link' || op == 'version' ? 'DOC' : 'LINK'), other, 'ENTITY');
                if (!results.containsKey(got[i])) results.put(got[i], new List<String>());
                results.get(got[i]).add(mode.substring(0, 1) + names[i]);
            }
        }
        List<String> told = new List<String>();
        for (String result : results.keySet()) told.add((results.size() == 1 ? 'all' : String.join(results.get(result), ',')) + '=' + result);
        out.add(label + ' ' + String.join(told, ' ; '));
    }

    static String named(String text, Id id, String name) {
        return id == null ? text : text.replace(String.valueOf(id), name + '18').replace(String.valueOf(id).left(15), name + '15');
    }

    static void report() {
        String told = String.join(out, ' | ').replaceAll('\\b(?=[a-zA-Z]*[0-9])([a-zA-Z0-9]{3})[a-zA-Z0-9]{12}([a-zA-Z0-9]{3})?\\b', '<$1>');
        told = told.replaceAll('System\\.DmlException (\\w+) failed\\. First exception on row 0( with id <id>)?; first error: ', '$1: ');
        told = told.replace('You do not have the level of access necessary to perform the operation you requested. Please contact the owner of the record or your administrator if access is necessary.', 'NOLEVEL');
        told = told.replace('INSUFFICIENT_ACCESS_OR_READONLY, insufficient access rights on object id', 'IAOR').replace('INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY, insufficient access rights on cross-reference id', 'CROSSREF');
        Assert.fail(told);
    }

    static Sb_Private__c hidden() {
        Sb_Private__c p = new Sb_Private__c(Name = 'FlPrivate');
        insert p;
        return p;
    }

    // To a record the user may not read, in the modes that run as the system.
    @IsTest
    static void toUnseenRecordInSystemMode() {
        ContentVersion f = file('unseen', null);
        User me = mk('flu1', 'Standard User', new List<String>());
        Sb_Private__c p = hidden();
        share(f, me.Id, 'C');
        System.runAs(me) {
            Savepoint sp = Database.setSavepoint();
            out.add('system with ' + Sb_LinkWith.attempt(sp, 'link', f.ContentDocumentId, p.Id, 'V', 'system'));
            out.add('api66 ' + Sb_LinkOld.attempt(sp, 'link', f.ContentDocumentId, p.Id, 'V', 'plain'));
            out.add('system without ' + Sb_LinkWithout.attempt(sp, 'link', f.ContentDocumentId, p.Id, 'V', 'system'));
        }
        report();
    }

    static void shares(ContentVersion f, User me, User third, Account a) {
        each('self V', 'link', f.ContentDocumentId, me.Id, 'V');
        each('self C', 'link', f.ContentDocumentId, me.Id, 'C');
        each('third V', 'link', f.ContentDocumentId, third.Id, 'V');
        each('third C', 'link', f.ContentDocumentId, third.Id, 'C');
        each('account V', 'link', f.ContentDocumentId, a.Id, 'V');
        Test.startTest();
        each('account C', 'link', f.ContentDocumentId, a.Id, 'C');
        each('version', 'version', f.ContentDocumentId, null, null);
        Test.stopTest();
    }

    static void changes(String label, Id linkId) {
        each(label + ' delete', 'unlink', linkId, null, null);
        each(label + ' visibility', 'Visibility', linkId, null, 'InternalUsers');
        each(label + ' same visibility', 'Visibility', linkId, null, 'AllUsers');
        each(label + ' sharetype C', 'ShareType', linkId, null, 'C');
        each(label + ' sharetype V', 'ShareType', linkId, null, 'V');
    }

    static void actorShares(String shareType) {
        ContentVersion f = file('actor', null);
        User me = mk('fla1', 'Standard User', new List<String>());
        User third = mk('fla2', 'Standard User', new List<String>());
        Account a = new Account(Name = 'FlAccount');
        insert a;
        if (shareType != null) share(f, me.Id, shareType);
        System.runAs(me) {
            shares(f, me, third, a);
        }
        report();
    }

    // The first link before Test.startTest, the second after it: each has its own DML limit.
    static void actorChanges(String shareType, String first, String second) {
        ContentVersion f = file('actor', null);
        User me = mk('fla1', 'Standard User', new List<String>());
        User other = mk('fla3', 'Standard User', new List<String>());
        Account a = new Account(Name = 'FlAccount');
        insert a;
        share(f, other.Id, 'V');
        Sb_Private__c p = hidden();
        share(f, p.Id, 'V');
        if (shareType != null) {
            share(f, a.Id, 'V');
            share(f, me.Id, shareType);
        }
        Map<String, Id> ids = new Map<String, Id>{ 'owner link' => linkOf(f, UserInfo.getUserId()), 'other link' => linkOf(f, other.Id), 'record link' => linkOf(f, p.Id) };
        if (shareType != null) {
            ids.put('account link', linkOf(f, a.Id));
            ids.put('own link', linkOf(f, me.Id));
        }
        System.runAs(me) {
            changes(first, ids.get(first));
            Test.startTest();
            changes(second, ids.get(second));
            Test.stopTest();
        }
        report();
    }

    @IsTest
    static void strangerShares() {
        actorShares(null);
    }

    @IsTest
    static void viewerShares() {
        actorShares('V');
    }

    @IsTest
    static void collaboratorShares() {
        actorShares('C');
    }

    @IsTest
    static void strangerChanges() {
        actorChanges(null, 'owner link', 'other link');
    }

    @IsTest
    static void strangerChangesRecordLink() {
        actorChanges(null, 'record link', 'record link');
    }

    static String typeOf(Id linkId) {
        ContentDocumentLink link = [SELECT ShareType, Visibility FROM ContentDocumentLink WHERE Id = :linkId];
        return link.ShareType + ' ' + link.Visibility;
    }

    // A record link that publishing made, beside one that an insert made.
    static void publishedAndInserted(String shareType, Boolean alsoAnother) {
        Account a = new Account(Name = 'FlPublished');
        Account b = new Account(Name = 'FlInserted');
        insert new List<Account>{ a, b };
        ContentVersion f = file('published', a.Id);
        share(f, b.Id, 'V');
        User me = mk('flp1', 'Standard User', new List<String>());
        if (shareType != null) share(f, me.Id, shareType);
        if (alsoAnother) share(f, mk('flp2', 'Standard User', new List<String>()).Id, 'V');
        Id published = linkOf(f, a.Id);
        Id inserted = linkOf(f, b.Id);
        out.add('types published ' + typeOf(published) + ' inserted ' + typeOf(inserted) + ' owner ' + typeOf(linkOf(f, UserInfo.getUserId())));
        System.runAs(me) {
            changes('published link', published);
            Test.startTest();
            changes('inserted link', inserted);
            Test.stopTest();
        }
        report();
    }

    @IsTest
    static void viewerChangesPublished() {
        publishedAndInserted('V', false);
    }

    @IsTest
    static void readerChangesPublishedBesideAUser() {
        publishedAndInserted(null, true);
    }

    @IsTest
    static void viewerChangesOthers() {
        actorChanges('V', 'owner link', 'other link');
    }

    @IsTest
    static void viewerChangesOwn() {
        actorChanges('V', 'own link', 'account link');
    }

    @IsTest
    static void collaboratorChangesOthers() {
        actorChanges('C', 'owner link', 'other link');
    }

    @IsTest
    static void collaboratorChangesOwn() {
        actorChanges('C', 'own link', 'account link');
    }

    static void ownerDoes(Boolean changing, String first, String second) {
        User me = mk('flw1', 'Standard User', new List<String>());
        User third = mk('flw2', 'Standard User', new List<String>());
        User other = mk('flw3', 'Standard User', new List<String>());
        Account a = new Account(Name = 'FlAccount');
        insert a;
        System.runAs(me) {
            ContentVersion f = file('owned', null);
            share(f, other.Id, 'V');
            share(f, a.Id, 'V');
            if (changing) {
                Map<String, Id> ids = new Map<String, Id>{ 'own I link' => linkOf(f, me.Id), 'other link' => linkOf(f, other.Id), 'account link' => linkOf(f, a.Id) };
                changes(first, ids.get(first));
                Test.startTest();
                changes(second, ids.get(second));
                Test.stopTest();
            } else {
                each('third V', 'link', f.ContentDocumentId, third.Id, 'V');
                each('third C', 'link', f.ContentDocumentId, third.Id, 'C');
                each('other again', 'link', f.ContentDocumentId, other.Id, 'C');
                each('account again', 'link', f.ContentDocumentId, a.Id, 'V');
                Test.startTest();
                each('version', 'version', f.ContentDocumentId, null, null);
                Test.stopTest();
            }
        }
        report();
    }

    @IsTest
    static void ownerShares() {
        ownerDoes(false, null, null);
    }

    @IsTest
    static void ownerChangesOwn() {
        ownerDoes(true, 'own I link', 'other link');
    }

    @IsTest
    static void ownerChangesAccountLink() {
        ownerDoes(true, 'account link', 'account link');
    }

    @IsTest
    static void administrator() {
        ContentVersion f;
        User owns = mk('fld1', 'Standard User', new List<String>());
        User me = mk('fld2', 'System Administrator', new List<String>());
        User other = mk('fld3', 'Standard User', new List<String>());
        Id owners;
        Id others;
        System.runAs(owns) {
            f = file('of a user', null);
            share(f, other.Id, 'V');
            owners = linkOf(f, owns.Id);
            others = linkOf(f, other.Id);
        }
        System.runAs(me) {
            each('self V', 'link', f.ContentDocumentId, me.Id, 'V');
            each('version', 'version', f.ContentDocumentId, null, null);
            changes('owner link', owners);
            Test.startTest();
            changes('other link', others);
            Test.stopTest();
        }
        report();
    }

    @IsTest
    static void throughAccount() {
        Account a = new Account(Name = 'FlShared');
        insert a;
        ContentVersion f = file('shared', a.Id);
        User me = mk('flt1', 'Standard User', new List<String>());
        User third = mk('flt2', 'Standard User', new List<String>());
        Id owners = linkOf(f, UserInfo.getUserId());
        Id accounts = linkOf(f, a.Id);
        System.runAs(me) {
            each('self V', 'link', f.ContentDocumentId, me.Id, 'V');
            each('third V', 'link', f.ContentDocumentId, third.Id, 'V');
            each('version', 'version', f.ContentDocumentId, null, null);
            changes('owner link', owners);
            Test.startTest();
            changes('account link', accounts);
            Test.stopTest();
        }
        report();
    }

    static String reads(ContentVersion v) {
        return Sb_FileWith.read(v.Id, v.ContentDocumentId);
    }

    static String links(ContentVersion v) {
        return 'links ' + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :v.ContentDocumentId];
    }

    @IsTest
    static void deletedRecord() {
        User me = mk('flr1', 'Standard User', new List<String>{ 'Sb_Sharing' });
        Account a = new Account(Name = 'FlGone');
        insert a;
        Sb_Private__c p = hidden();
        insert new Sb_Private__Share(ParentId = p.Id, UserOrGroupId = me.Id, AccessLevel = 'Read');
        ContentVersion f = file('on account', a.Id);
        ContentVersion g = file('on record', p.Id);
        System.runAs(me) {
            out.add('before ' + reads(f) + ' / ' + reads(g));
        }
        out.add('owner before ' + links(f) + ' ' + links(g));
        delete a;
        delete p;
        out.add('owner after ' + links(f) + ' ' + links(g));
        Test.startTest();
        System.runAs(me) {
            out.add('after ' + reads(f) + ' / ' + reads(g));
        }
        undelete a;
        System.runAs(me) {
            out.add('undeleted ' + reads(f));
        }
        out.add('owner undeleted ' + links(f));
        Test.stopTest();
        report();
    }
}
