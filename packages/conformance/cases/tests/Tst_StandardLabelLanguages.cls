// The labels of standard objects and fields for a user of another language, and those of the fields the platform gives a custom object, a custom setting, a share, a history, a platform event and a custom metadata type.
// A language the org does not have fails the insert of the user.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_StandardLabelLanguages {
    static User speaking(String language) {
        User u = new User(LastName = 'Sl', Alias = 'sl', Email = 'sl@example.com', Username = 'sl' + language + '.labels@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'en_US',
            EmailEncodingKey = 'UTF-8', LanguageLocaleKey = language);
        insert u;
        return u;
    }

    static String seenIn(String language) {
        User u = speaking(language);
        List<String> out = new List<String>{ language };
        System.runAs(u) {
            for (SObjectType t : new List<SObjectType>{ Account.SObjectType, Contact.SObjectType, Opportunity.SObjectType, Lead.SObjectType, Case.SObjectType, User.SObjectType, Task.SObjectType, AccountShare.SObjectType, OpportunityLineItem.SObjectType, ApexClass.SObjectType, Sb_Parent__c.SObjectType }) {
                out.add(t + ' ' + t.getDescribe().getLabel() + ' / ' + t.getDescribe().getLabelPlural());
            }
            for (SObjectField f : new List<SObjectField>{ Account.Id, Account.Name, Account.ParentId, Account.Industry, Account.BillingCity, Account.OwnerId, Account.CreatedDate, Contact.Email, Contact.AccountId, Contact.LastName, Opportunity.StageName, Opportunity.CloseDate, Opportunity.IsWon, User.LanguageLocaleKey, AccountShare.RowCause, ApexClass.Body }) {
                out.add(f.getDescribe().getSObjectType() + '.' + f + ' ' + f.getDescribe().getLabel());
            }
            for (SObjectField f : new List<SObjectField>{ Sb_Parent__c.Id, Sb_Parent__c.Name, Sb_Parent__c.OwnerId, Sb_Parent__c.CreatedById, Sb_Parent__c.CreatedDate, Sb_Parent__c.IsDeleted, Sb_Parent__c.SystemModstamp }) {
                out.add('Sb_Parent__c.' + f + ' ' + f.getDescribe().getLabel());
            }
        }
        return String.join(out, '\n');
    }

    @IsTest static void spanish() { Assert.fail(seenIn('es')); }
    @IsTest static void mexicanSpanish() { Assert.fail(seenIn('es_MX')); }
    @IsTest static void french() { Assert.fail(seenIn('fr')); }
    @IsTest static void canadianFrench() { Assert.fail(seenIn('fr_CA')); }
    @IsTest static void danish() { Assert.fail(seenIn('da')); }
    @IsTest static void german() { Assert.fail(seenIn('de')); }
    @IsTest static void japanese() { Assert.fail(seenIn('ja')); }
    @IsTest static void britishEnglish() { Assert.fail(seenIn('en_GB')); }
    @IsTest static void arabic() { Assert.fail(seenIn('ar')); }
    @IsTest static void english() { Assert.fail(seenIn('en_US')); }

    @IsTest static void everyLanguage() {
        List<String> out = new List<String>();
        for (String language : new List<String>{ 'de', 'es', 'fr', 'it', 'ja', 'sv', 'ko', 'zh_TW', 'zh_CN', 'pt_BR', 'nl_NL', 'da', 'th', 'fi', 'ru', 'es_MX', 'no' }) {
            System.runAs(speaking(language)) {
                out.add(language + ' ' + Account.SObjectType.getDescribe().getLabelPlural() + ', ' + Contact.Phone.getDescribe().getLabel() + ', ' + Opportunity.Probability.getDescribe().getLabel() + ', ' + Sb_Parent__c.LastModifiedById.getDescribe().getLabel());
            }
        }
        Assert.fail(String.join(out, '\n'));
    }

    @IsTest static void everyFieldOfContact() {
        List<String> out = new List<String>();
        System.runAs(speaking('es')) {
            Map<String, SObjectField> fields = Contact.SObjectType.getDescribe().fields.getMap();
            for (String name : new List<String>{ 'Id', 'IsDeleted', 'MasterRecordId', 'Salutation', 'FirstName', 'Name', 'OtherStreet', 'MailingAddress', 'Fax', 'ReportsToId', 'Title', 'LeadSource', 'Birthdate', 'OwnerId', 'LastActivityDate', 'EmailBouncedReason', 'PhotoUrl', 'Jigsaw' }) {
                out.add(name + ' ' + fields.get(name).getDescribe().getLabel());
            }
        }
        Assert.fail(String.join(out, '\n'));
    }

    @IsTest static void platformFieldsOfCustomObjects() {
        List<String> out = new List<String>();
        System.runAs(speaking('es')) {
            for (SObjectField f : new List<SObjectField>{ Sb_Hier__c.Name, Sb_Hier__c.SetupOwnerId, Sb_List__c.Name, Sb_Hist__c.Name }) {
                out.add(f.getDescribe().getSObjectType() + '.' + f + ' ' + f.getDescribe().getLabel());
            }
            for (String name : new List<String>{ 'Sb_Parent__Share', 'Sb_Hist__History', 'Sb_Event__e', 'Sb_KinAnt__mdt' }) {
                SObjectType t = Schema.getGlobalDescribe().get(name);
                if (t == null) {
                    out.add(name + ' none');
                    continue;
                }
                out.add(name + ' ' + t.getDescribe().getLabel() + ' / ' + t.getDescribe().getLabelPlural());
                Map<String, SObjectField> fields = t.getDescribe().fields.getMap();
                List<String> names = new List<String>(fields.keySet());
                names.sort();
                for (String field : names) if (!field.endsWith('__c')) out.add(name + '.' + field + ' ' + fields.get(field).getDescribe().getLabel());
            }
        }
        Assert.fail(String.join(out, '\n'));
    }

    @IsTest static void fieldSetMembers() {
        List<String> out = new List<String>();
        System.runAs(speaking('es')) {
            for (Schema.FieldSetMember m : SObjectType.Sb_Child__c.fieldSets.Sb_Path.getFields()) out.add(m.getFieldPath() + ' ' + m.getLabel());
            for (Schema.FieldSetMember m : SObjectType.Sb_Rec__c.fieldSets.Sb_Listing.getFields()) out.add(m.getFieldPath() + ' ' + m.getLabel() + ' ' + JSON.serialize(m));
        }
        Assert.fail(String.join(out, '\n'));
    }
}
