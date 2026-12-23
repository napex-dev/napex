@IsTest
private class Tst_StandardControllerIdLength {
    @IsTest
    static void idFromSavedRecord() {
        Account a = new Account(Name = 'Sc Id');
        insert a;
        ApexPages.StandardController sc = new ApexPages.StandardController(a);
        String viaString = '' + sc.getId();
        System.assertEquals('x', viaString.length() + ' ' + (sc.getId() == a.Id) + ' ' + (String.valueOf(sc.getId()) == String.valueOf(a.Id)) + ' record ' + String.valueOf(a.Id).length() + ' ' + sc.getRecord().Id);
    }

    @IsTest
    static void idFromUnsavedRecord() {
        ApexPages.StandardController sc = new ApexPages.StandardController(new Account(Name = 'unsaved'));
        System.assertEquals('x', '' + sc.getId());
    }

    @IsTest
    static void idFromRecordWithGivenId() {
        Account a = new Account(Id = '001000000000001AAA', Name = 'given');
        ApexPages.StandardController sc = new ApexPages.StandardController(a);
        System.assertEquals('x', ('' + sc.getId()).length() + ' ' + sc.getId());
    }

    @IsTest
    static void idFromCustomObject() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'Sc Custom');
        insert p;
        ApexPages.StandardController sc = new ApexPages.StandardController(p);
        System.assertEquals('x', ('' + sc.getId()).length() + ' ' + ((Id) sc.getId()).getSObjectType());
    }

    @IsTest
    static void idUsedAsAString() {
        Account a = new Account(Name = 'Sc Str');
        insert a;
        ApexPages.StandardController sc = new ApexPages.StandardController(a);
        String s = sc.getId();
        Id i = sc.getId();
        System.assertEquals('x', s.length() + ' ' + String.valueOf(i).length() + ' ' + ('p_' + sc.getId()).length() + ' ' + ('p_' + (a.Name == null ? sc.getId() : 'z (' + sc.getId() + ')')).length());
    }
}
