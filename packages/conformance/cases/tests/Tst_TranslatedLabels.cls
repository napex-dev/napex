@IsTest
private class Tst_TranslatedLabels {
    static User newUser(String language, String seq) {
        return new User(
            LastName = 'Tr' + seq,
            Alias = 'tr' + seq,
            Email = 'tr' + seq + '@example.com',
            Username = 'tr' + seq + '.translated@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'en_US',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = language
        );
    }

    // An object's label and plural label are the running user's language's where the object has a translation (objectTranslations), else the master label.
    // A field's label is not recorded: the org kept the master label of a translated custom field in every describe this case tried.
    @IsTest
    static void translatedObjectLabelsFollowTheUsersLanguage() {
        System.assertEquals('Sb Place', Sb_Place__c.SObjectType.getDescribe().getLabel());
        User es = newUser('es', '1');
        insert es;
        System.runAs(es) {
            System.assertEquals('es', UserInfo.getLanguage());
            System.assertEquals('Lugar Sb', Sb_Place__c.SObjectType.getDescribe().getLabel());
            System.assertEquals('Lugares Sb', Sb_Place__c.SObjectType.getDescribe().getLabelPlural());
            System.assertEquals('Sb Parent', Sb_Parent__c.SObjectType.getDescribe().getLabel());
        }
        User en = newUser('en_US', '2');
        insert en;
        System.runAs(en) {
            System.assertEquals('Sb Place', Sb_Place__c.SObjectType.getDescribe().getLabel());
        }
    }
}
