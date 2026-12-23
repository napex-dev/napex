// Field access through relationships, for Minimum Access users: Sb_ChildAccess alone (Sb_Child__c with Amount__c editable and When__c read only, Sb_Parent__c readable with no field), and with Sb_ObjOnly too
// (Sb_Parent__c with Tier__c editable, Score__c read only). A relationship field, a child subquery, stripInaccessible over related records and Database.* in user mode on a read only field.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FieldAccessRelations {
    static User mk(String alias, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Far', Alias = alias, Email = alias + '@example.com', Username = alias + '.far@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN :sets]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static void data() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'rel', Tier__c = 't', Score__c = 3, Active__c = true);
        insert p;
        insert new Sb_Child__c(Parent__c = p.Id, Amount__c = 5, Kind__c = 'k');
    }

    static String q(String label, String soql) {
        try { return label + ' ' + Database.query(soql, AccessLevel.USER_MODE).size(); } catch (Exception e) { return label + ' ' + e.getTypeName() + ' ' + e.getMessage(); }
    }

    static List<String> queries() {
        List<String> out = new List<String>();
        out.add(q('child with parent name', 'SELECT Id, Parent__r.Name FROM Sb_Child__c'));
        out.add(q('child with parent tier', 'SELECT Id, Parent__r.Tier__c FROM Sb_Child__c'));
        out.add(q('child with parent hidden', 'SELECT Id, Parent__r.Active__c FROM Sb_Child__c'));
        out.add(q('child hidden field', 'SELECT Id, Kind__c FROM Sb_Child__c'));
        out.add(q('child where parent hidden', 'SELECT Id FROM Sb_Child__c WHERE Parent__r.Active__c = true'));
        out.add(q('child order by parent hidden', 'SELECT Id FROM Sb_Child__c ORDER BY Parent__r.Active__c'));
        out.add(q('parent with children amount', 'SELECT Id, (SELECT Amount__c FROM Children__r) FROM Sb_Parent__c'));
        out.add(q('parent with children hidden', 'SELECT Id, (SELECT Kind__c FROM Children__r) FROM Sb_Parent__c'));
        out.add(q('parent where child hidden', 'SELECT Id FROM Sb_Parent__c WHERE Id IN (SELECT Parent__c FROM Sb_Child__c WHERE Kind__c = \'k\')'));
        return out;
    }

    @IsTest static void childAccessOnly() {
        data();
        User u = mk('far1', new List<String>{ 'Sb_ChildAccess' });
        List<String> out;
        System.runAs(u) { out = queries(); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void childAndParentAccess() {
        data();
        User u = mk('far2', new List<String>{ 'Sb_ChildAccess', 'Sb_ObjOnly' });
        List<String> out;
        System.runAs(u) { out = queries(); }
        Assert.fail(String.join(out, ' | '));
    }

    static String keys(SObject r) {
        List<String> names = new List<String>(r.getPopulatedFieldsAsMap().keySet());
        names.sort();
        return String.valueOf(names);
    }

    @IsTest static void stripRelated() {
        data();
        User u = mk('far3', new List<String>{ 'Sb_ChildAccess', 'Sb_ObjOnly' });
        List<String> out = new List<String>();
        List<Sb_Parent__c> parents = [SELECT Id, Name, Tier__c, Active__c, (SELECT Id, Amount__c, Kind__c FROM Children__r) FROM Sb_Parent__c];
        List<Sb_Child__c> children = [SELECT Id, Amount__c, Kind__c, Parent__r.Tier__c, Parent__r.Active__c FROM Sb_Child__c];
        System.runAs(u) {
            for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.UPDATABLE, AccessType.CREATABLE, AccessType.UPSERTABLE }) {
                try {
                    SObjectAccessDecision d = Security.stripInaccessible(t, parents);
                    Sb_Parent__c r = (Sb_Parent__c) d.getRecords()[0];
                    out.add(t + ' parent keys ' + keys(r) + ' child keys ' + keys(r.Children__r[0]) + ' removed ' + d.getRemovedFields() + ' modified ' + d.getModifiedIndexes());
                } catch (Exception e) { out.add(t + ' parents ' + e.getTypeName() + ' ' + e.getMessage()); }
                try {
                    SObjectAccessDecision d = Security.stripInaccessible(t, children);
                    Sb_Child__c r = (Sb_Child__c) d.getRecords()[0];
                    out.add(t + ' child keys ' + keys(r) + ' parent keys ' + keys(r.Parent__r) + ' removed ' + d.getRemovedFields() + ' modified ' + d.getModifiedIndexes());
                } catch (Exception e) { out.add(t + ' children ' + e.getTypeName() + ' ' + e.getMessage()); }
            }
        }
        Assert.fail(String.join(out, ' | '));
    }

    static String tryStrip(String label, AccessType t, List<SObject> rows) {
        try {
            SObjectAccessDecision d = Security.stripInaccessible(t, rows);
            return label + ' ' + t + ' removed ' + d.getRemovedFields();
        } catch (Exception e) { return label + ' ' + t + ' ' + e.getTypeName() + ' ' + e.getMessage(); }
    }

    // Where a row comes from decides whether an update strip of it is refused: queried by another user, by the same user in system mode, queried plain, built in code, or cloned.
    @IsTest static void stripByOrigin() {
        data();
        User u = mk('far5', new List<String>{ 'Sb_ObjOnly' });
        List<String> out = new List<String>();
        List<Sb_Parent__c> outside = [SELECT Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c];
        List<Sb_Parent__c> cloned = outside.deepClone(true);
        System.runAs(u) {
            List<Sb_Parent__c> plain = [SELECT Name, Tier__c, Score__c FROM Sb_Parent__c];
            List<Sb_Parent__c> inSystem = [SELECT Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c WITH SYSTEM_MODE];
            List<Sb_Parent__c> dynamicSystem = Database.query('SELECT Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c', AccessLevel.SYSTEM_MODE);
            List<Sb_Parent__c> built = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'b', Tier__c = 't', Score__c = 1, Active__c = true) };
            for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.UPDATABLE, AccessType.CREATABLE }) {
                out.add(tryStrip('queried outside', t, outside));
                out.add(tryStrip('cloned', t, cloned));
                out.add(tryStrip('queried plain', t, plain));
                out.add(tryStrip('queried system mode', t, inSystem));
                out.add(tryStrip('dynamic system mode', t, dynamicSystem));
                out.add(tryStrip('built', t, built));
            }
        }
        Assert.fail(String.join(out, ' | '));
    }

    // A parent the user may read with children of an object it may not (Sb_ObjOnly has no Sb_Child__c), and the Sb_ChildAccess user's children whose parent it may read but not field by field.
    @IsTest static void stripInaccessibleRelated() {
        data();
        User u = mk('far6', new List<String>{ 'Sb_ObjOnly' });
        List<String> out = new List<String>();
        List<Sb_Parent__c> parents = [SELECT Id, Name, Tier__c, (SELECT Id, Amount__c FROM Children__r) FROM Sb_Parent__c];
        List<Sb_Child__c> children = [SELECT Id, Amount__c, Parent__r.Name, Parent__r.Tier__c FROM Sb_Child__c];
        System.runAs(u) {
            for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.UPDATABLE, AccessType.CREATABLE }) {
                try {
                    SObjectAccessDecision d = Security.stripInaccessible(t, parents);
                    Sb_Parent__c r = (Sb_Parent__c) d.getRecords()[0];
                    out.add(t + ' parents keys ' + keys(r) + ' children ' + (r.Children__r == null ? 'null' : String.valueOf(r.Children__r.size())) + ' removed ' + d.getRemovedFields());
                } catch (Exception e) { out.add(t + ' parents ' + e.getTypeName() + ' ' + e.getMessage()); }
                try {
                    SObjectAccessDecision d = Security.stripInaccessible(t, children);
                    out.add(t + ' children removed ' + d.getRemovedFields());
                } catch (Exception e) { out.add(t + ' children ' + e.getTypeName() + ' ' + e.getMessage()); }
            }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void databaseUserModeReadOnly() {
        User u = mk('far4', new List<String>{ 'Sb_ObjOnly' });
        List<String> out = new List<String>();
        System.runAs(u) {
            Database.SaveResult sr = Database.insert(new Sb_Parent__c(Name = 'a', Score__c = 1), false, AccessLevel.USER_MODE);
            out.add('insert read only partial ' + sr.isSuccess() + (sr.isSuccess() ? '' : ' ' + sr.getErrors()[0].getStatusCode() + ' ' + sr.getErrors()[0].getFields() + ' ' + sr.getErrors()[0].getMessage()));
            try { Database.insert(new Sb_Parent__c(Name = 'b', Score__c = 1), true, AccessLevel.USER_MODE); out.add('insert read only all or none ok'); } catch (Exception e) { out.add('insert read only all or none ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'c'), new Sb_Parent__c(Name = 'd', Score__c = 1) }, AccessLevel.USER_MODE); out.add('insert list ok'); } catch (Exception e) { out.add('insert list ' + e.getTypeName() + ' ' + e.getMessage()); }
            Sb_Parent__c ok = new Sb_Parent__c(Name = 'e', Tier__c = 't');
            insert as user ok;
            ok.Score__c = 7;
            Database.SaveResult ur = Database.update(ok, false, AccessLevel.USER_MODE);
            out.add('update read only partial ' + ur.isSuccess() + (ur.isSuccess() ? '' : ' ' + ur.getErrors()[0].getStatusCode() + ' ' + ur.getErrors()[0].getFields() + ' ' + ur.getErrors()[0].getMessage()));
            Database.UpsertResult up = Database.upsert(new Sb_Parent__c(Name = 'f', Score__c = 2), false, AccessLevel.USER_MODE);
            out.add('upsert read only partial ' + up.isSuccess() + (up.isSuccess() ? '' : ' ' + up.getErrors()[0].getStatusCode() + ' ' + up.getErrors()[0].getMessage()));
        }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }
}
