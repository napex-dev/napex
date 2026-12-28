// What a link in user mode to a record the user may not read answers, and what a user reads after linking a file they had no access to, in system mode from no sharing.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FileLinkUnseen {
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

    static void fail(List<String> out) {
        Assert.fail(String.join(out, ' | ').replaceAll('\\b(?=[a-zA-Z]*[0-9])([a-zA-Z0-9]{3})[a-zA-Z0-9]{12}([a-zA-Z0-9]{3})?\\b', '<$1>'));
    }

    @IsTest
    static void inUserMode() {
        ContentVersion f = file('unseen', null);
        User me = mk('flu1', 'Standard User', new List<String>());
        Sb_Private__c p = new Sb_Private__c(Name = 'FlPrivate');
        insert p;
        insert new ContentDocumentLink(ContentDocumentId = f.ContentDocumentId, LinkedEntityId = me.Id, ShareType = 'C');
        List<String> out = new List<String>();
        System.runAs(me) {
            try {
                insert as user new ContentDocumentLink(ContentDocumentId = f.ContentDocumentId, LinkedEntityId = p.Id, ShareType = 'V');
                out.add('linked');
            } catch (Exception e) {
                out.add(e.getMessage());
            }
        }
        fail(out);
    }

    @IsTest
    static void afterLinkingAnother() {
        ContentVersion f = file('stranger', null);
        User me = mk('flu2', 'Standard User', new List<String>());
        User third = mk('flu3', 'Standard User', new List<String>());
        List<String> out = new List<String>();
        System.runAs(me) {
            out.add('before ' + Sb_FileWith.read(f.Id, f.ContentDocumentId));
            Sb_LinkKeep.link(f.ContentDocumentId, third.Id);
            out.add('links ' + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :f.ContentDocumentId]);
            out.add('after ' + Sb_FileWith.read(f.Id, f.ContentDocumentId));
        }
        fail(out);
    }
}
