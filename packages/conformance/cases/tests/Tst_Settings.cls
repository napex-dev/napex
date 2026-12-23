@IsTest
private class Tst_Settings {
    @IsTest
    static void emptyOrg() {
        Sb_Hier__c d = Sb_Hier__c.getOrgDefaults();
        System.assertNotEquals(null, d);
        System.assertEquals(null, d.Id);
        System.assertEquals(null, d.Note__c);
        System.assertEquals(null, Sb_Hier__c.getValues(UserInfo.getUserId()));
        System.assertEquals(0, Sb_List__c.getAll().size());
    }

    @IsTest
    static void insertedRecordsAreVisible() {
        insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Note__c = 'org', Count__c = 7);
        System.assertEquals('org', Sb_Hier__c.getOrgDefaults().Note__c);
        System.assertEquals(7, Sb_Hier__c.getInstance().Count__c);
        insert new Sb_Hier__c(SetupOwnerId = UserInfo.getUserId(), Note__c = 'user');
        System.assertEquals('user', Sb_Hier__c.getInstance().Note__c);
        System.assertEquals(7, Sb_Hier__c.getInstance().Count__c);
        System.assertEquals('org', Sb_Hier__c.getOrgDefaults().Note__c);
        System.assertEquals('user', Sb_Hier__c.getValues(UserInfo.getUserId()).Note__c);
        System.assertEquals(null, Sb_Hier__c.getValues(UserInfo.getUserId()).Count__c);
    }

    @IsTest
    static void listSetting() {
        insert new List<Sb_List__c>{ new Sb_List__c(Name = 'Beta', Note__c = 'b'), new Sb_List__c(Name = 'alpha', Note__c = 'a') };
        System.assertEquals(2, Sb_List__c.getAll().size());
        System.assertEquals('b', Sb_List__c.getInstance('Beta').Note__c);
        System.assertEquals(null, Sb_List__c.getInstance('BETA'));
        System.assertEquals('a', Sb_List__c.getValues('alpha').Note__c);
    }

    @IsTest
    static void invalidSetupOwner() {
        Id acc = '001000000000000AAA';
        try {
            Sb_Hier__c.getInstance(acc);
            System.assert(false, 'expected an exception');
        } catch (System.InvalidParameterValueException e) {
            System.assertEquals('Invalid SetupOwner for Custom Settings: 001000000000000AAA', e.getMessage());
        }
    }

    @IsTest
    static void doesNotLeakIntoNextMethod() {
        System.assertEquals(null, Sb_Hier__c.getOrgDefaults().Id);
        System.assertEquals(0, Sb_List__c.getAll().size());
    }
}
