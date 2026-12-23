@IsTest
private class Tst_UpsertSystemMode {
    @IsTest
    static void systemModeListByExternalId() {
        List<Sb_Parent__c> first = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Usm One', Ext__c = 'usm-1', Score__c = 1), new Sb_Parent__c(Name = 'Usm Two', Ext__c = 'usm-2', Score__c = 2) };
        List<Database.UpsertResult> r1 = Database.upsert(first, Sb_Parent__c.Ext__c, AccessLevel.SYSTEM_MODE);
        System.debug('first ' + r1.size() + ' ' + r1[0].isCreated() + ' ' + r1[1].isCreated() + ' ' + r1[0].isSuccess());
        List<Sb_Parent__c> second = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Usm One changed', Ext__c = 'usm-1', Score__c = 10), new Sb_Parent__c(Name = 'Usm Three', Ext__c = 'usm-3') };
        List<Database.UpsertResult> r2 = Database.upsert(second, Sb_Parent__c.Ext__c, AccessLevel.SYSTEM_MODE);
        System.debug('second ' + r2[0].isCreated() + ' ' + r2[1].isCreated() + ' ' + (second[0].Id == first[0].Id));
        System.debug('rows ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c LIKE 'usm-%'] + ' ' + [SELECT Name FROM Sb_Parent__c WHERE Ext__c = 'usm-1'].Name);
        System.debug('dml statements ' + Limits.getDmlStatements() + ' rows ' + Limits.getDmlRows());
    }

    @IsTest
    static void systemModeAllOrNoneFalseAndTrue() {
        List<Sb_Parent__c> rows = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Usm A', Ext__c = 'usm-a'), new Sb_Parent__c(Ext__c = 'usm-b') };
        List<Database.UpsertResult> rs = Database.upsert(rows, Sb_Parent__c.Ext__c, false, AccessLevel.SYSTEM_MODE);
        for (Database.UpsertResult r : rs) System.debug('false ' + r.isSuccess() + ' ' + r.isCreated() + ' ' + r.getErrors());
        try {
            Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Ext__c = 'usm-c') }, Sb_Parent__c.Ext__c, true, AccessLevel.SYSTEM_MODE);
            System.debug('true: no exception');
        } catch (Exception e) { System.debug('true: ' + e.getTypeName() + ': ' + e.getMessage()); }
        System.debug('rows ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c LIKE 'usm-%']);
    }

    @IsTest
    static void systemModeSingleAndNullLevel() {
        Database.UpsertResult r = Database.upsert(new Sb_Parent__c(Name = 'Usm S', Ext__c = 'usm-s'), Sb_Parent__c.Ext__c, AccessLevel.SYSTEM_MODE);
        System.debug('single ' + r.isSuccess() + ' ' + r.isCreated());
        try {
            Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Usm N', Ext__c = 'usm-n') }, Sb_Parent__c.Ext__c, (AccessLevel) null);
            System.debug('null level: no exception');
        } catch (Exception e) { System.debug('null level: ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
}
