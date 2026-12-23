// A user of the custom profile Sb_Custom (main/default/profiles): Sb_Parent__c create, read and edit, Tier__c editable, Score__c read only, Account read with Type only.
// The access of a profile that source defines: object and field flags, user mode queries and saves, stripInaccessible, and a permission set assigned beside it.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_CustomProfile {
    static User mk(String alias, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Sb_Custom'];
        User u = new User(LastName = 'Cp', Alias = alias, Email = alias + '@example.com', Username = alias + '.cp@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN :sets]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String observe() {
        List<String> out = new List<String>();
        for (Schema.SObjectType t : new List<Schema.SObjectType>{ Sb_Parent__c.SObjectType, Account.SObjectType, Contact.SObjectType, Sb_Child__c.SObjectType }) {
            Schema.DescribeSObjectResult d = t.getDescribe();
            out.add(d.getName() + ' ' + d.isAccessible() + '/' + d.isCreateable() + '/' + d.isUpdateable() + '/' + d.isDeletable());
        }
        for (Schema.SObjectField f : new List<Schema.SObjectField>{ Sb_Parent__c.Tier__c, Sb_Parent__c.Score__c, Sb_Parent__c.Active__c, Account.Type, Account.Industry, Account.Name }) {
            Schema.DescribeFieldResult r = f.getDescribe();
            out.add(r.getLabel() + ' ' + r.isAccessible() + '/' + r.isCreateable() + '/' + r.isUpdateable());
        }
        for (String soql : new List<String>{ 'SELECT Id, Tier__c, Score__c FROM Sb_Parent__c', 'SELECT Id, Active__c FROM Sb_Parent__c', 'SELECT Id, Type FROM Account', 'SELECT Id, Industry FROM Account', 'SELECT Id FROM Contact', 'SELECT Id FROM Sb_Child__c' }) {
            try { out.add(soql.substringAfter('SELECT ').substringBefore(' FROM') + ' ' + soql.substringAfterLast(' ') + ' ' + Database.query(soql, AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add(soql.substringAfter('SELECT ').substringBefore(' FROM') + ' ' + soql.substringAfterLast(' ') + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        try { insert as user new Sb_Parent__c(Name = 'n', Tier__c = 't'); out.add('insert tier ok'); } catch (Exception e) { out.add('insert tier ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { insert as user new Sb_Parent__c(Name = 'n', Score__c = 1); out.add('insert score ok'); } catch (Exception e) { out.add('insert score ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { insert as user new Account(Name = 'a'); out.add('insert account ok'); } catch (Exception e) { out.add('insert account ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { delete as user [SELECT Id FROM Sb_Parent__c WITH SYSTEM_MODE LIMIT 1]; out.add('delete parent ok'); } catch (Exception e) { out.add('delete parent ' + e.getTypeName() + ' ' + e.getMessage()); }
        List<Sb_Parent__c> rows = [SELECT Id, Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c WITH SYSTEM_MODE LIMIT 1];
        for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.UPDATABLE }) {
            try { SObjectAccessDecision s = Security.stripInaccessible(t, rows); out.add('strip ' + t + ' removed ' + s.getRemovedFields()); } catch (Exception e) { out.add('strip ' + t + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        return String.join(out, ', ');
    }

    @IsTest static void profileAlone() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = mk('cp1', new List<String>());
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }

    @IsTest static void profileWithPermissionSet() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = mk('cp2', new List<String>{ 'Sb_ChildAccess' });
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }
}
