@IsTest
private class Tst_Q90Describe {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static String typesOf(SObjectType t) {
        List<String> parts = new List<String>();
        for (Schema.RecordTypeInfo info : t.getDescribe().getRecordTypeInfos()) {
            parts.add(info.getDeveloperName() + (info.isDefaultRecordTypeMapping() ? '*' : '') + (info.isAvailable() ? '' : '!'));
        }
        return String.join(parts, ' ') + ' | byName ' + new List<String>(t.getDescribe().getRecordTypeInfosByName().keySet()) + ' | byDev ' + new List<String>(t.getDescribe().getRecordTypeInfosByDeveloperName().keySet());
    }

    @IsTest
    static void recordTypeOrder() {
        show(new List<String>{ 'pick ' + typesOf(Sb_RtPick__c.SObjectType), 'bare ' + typesOf(Sb_RtBare__c.SObjectType), 'order ' + typesOf(Sb_RtOrder__c.SObjectType) });
    }

    @IsTest
    static void folderName() {
        List<String> out = new List<String>();
        EmailTemplate org = new EmailTemplate(Name = 'Q90 org', DeveloperName = 'Q90_org', TemplateType = 'text', FolderId = UserInfo.getOrganizationId(), IsActive = true);
        try {
            insert org;
            out.add('org ' + [SELECT FolderName FROM EmailTemplate WHERE Id = :org.Id].FolderName);
        } catch (Exception e) {
            out.add(e.getTypeName() + ': ' + e.getMessage());
        }
        show(out);
    }

    @IsTest
    static void customLabelsInAnotherLanguage() {
        User u = new User(LastName = 'Lang', Alias = 'q90lang', Email = 'q90lang@example.com', Username = 'q90lang' + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Europe/Paris', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'da', ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id);
        insert u;
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('language ' + UserInfo.getLanguage());
            out.add('custom ' + Sb_Place__c.SObjectType.getDescribe().getLabel() + ' ' + Sb_List__c.Note__c.getDescribe().getLabel());
            out.add('picklist ' + Account.Industry.getDescribe().getPicklistValues()[0].getLabel());
        }
        show(out);
    }

    @IsTest
    static void listSettingSearch() {
        List<String> out = new List<String>();
        out.add('list ' + Sb_List__c.SObjectType.getDescribe().isSearchable() + ' hier ' + Sb_Hier__c.SObjectType.getDescribe().isSearchable() + ' object ' + Sb_Place__c.SObjectType.getDescribe().isSearchable());
        try {
            Search.query('FIND \'abc\' RETURNING Sb_List__c');
            out.add('sosl ok');
        } catch (Exception e) {
            out.add(e.getTypeName() + ': ' + e.getMessage());
        }
        show(out);
    }
}
