@IsTest
private class Tst_SetupObjects {
    // The org's setup objects are visible to a test without SeeAllData; its data objects are not.
    @IsTest
    static void emailTemplateIsVisible() {
        System.assertEquals(1, [SELECT COUNT() FROM EmailTemplate]);
        EmailTemplate t = [SELECT Name, DeveloperName, TemplateType, IsActive FROM EmailTemplate WHERE DeveloperName = 'CommerceReorderPortalInvitation'];
        System.assertEquals('custom', t.TemplateType);
        System.assert(t.IsActive);
    }

    @IsTest
    static void insertedTemplateJoinsTheOrgsOwn() {
        Id folderId = [SELECT FolderId FROM EmailTemplate].FolderId;
        insert new EmailTemplate(Name = 'Sandbar', DeveloperName = 'Sandbar_Template', FolderId = folderId, TemplateType = 'text', TemplateStyle = 'none', IsActive = true);
        System.assertEquals(2, [SELECT COUNT() FROM EmailTemplate]);
        System.assertEquals(1, [SELECT COUNT() FROM EmailTemplate WHERE DeveloperName = 'CommerceReorderPortalInvitation']);
        System.assertEquals(1, [SELECT COUNT() FROM EmailTemplate WHERE DeveloperName = 'Sandbar_Template']);
    }

    @IsTest
    static void insertedTemplateDoesNotReachTheNextMethod() {
        System.assertEquals(0, [SELECT COUNT() FROM EmailTemplate WHERE DeveloperName = 'Sandbar_Template']);
    }

    @IsTest
    static void orgWideEmailAddressesAreVisible() {
        System.assertEquals(0, [SELECT COUNT() FROM OrgWideEmailAddress]);
    }

    @IsTest
    static void dataObjectsAreEmpty() {
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }
}
