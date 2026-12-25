@IsTest
private class Tst_Q90Query {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest
    static void typeofWithoutElse() {
        Account a = new Account(Name = 'Typed');
        insert a;
        Opportunity o = new Opportunity(Name = 'Deal', StageName = 'Prospecting', CloseDate = Date.newInstance(2024, 1, 1), AccountId = a.Id);
        insert o;
        insert new Task(Subject = 'one', WhatId = o.Id);
        Task t = [SELECT Subject, TYPEOF What WHEN Account THEN Name, Phone END FROM Task WHERE Subject = 'one'];
        List<String> out = new List<String>();
        out.add('what null ' + (t.What == null));
        SObject parent = t.getSObject('What');
        out.add('type ' + (parent == null ? 'null' : String.valueOf(parent.getSObjectType())));
        out.add('json [' + JSON.serialize(t).replace(String.valueOf(o.Id), 'OPP').replace(String.valueOf(t.Id), 'TASK').substringAfter('"What":') + ']');
        if (parent != null) {
            out.add('populated ' + parent.getPopulatedFieldsAsMap().keySet());
            try {
                out.add('name ' + parent.get('Name'));
            } catch (Exception e) {
                out.add(e.getTypeName() + ': ' + e.getMessage());
            }
            out.add('instanceof ' + (parent instanceof Name) + ' ' + (parent instanceof Opportunity));
        }
        show(out);
    }

    static User limited(String suffix, String objectName, String fieldName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Lim' + suffix, Alias = 'lim' + suffix, Email = 'lim' + suffix + '@example.com', Username = 'lim' + suffix + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Europe/Paris', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        PermissionSet ps = new PermissionSet(Name = 'Q90_' + suffix, Label = 'Q90 ' + suffix);
        insert ps;
        insert new ObjectPermissions(ParentId = ps.Id, SobjectType = objectName, PermissionsRead = true);
        if (fieldName != null) {
            insert new FieldPermissions(ParentId = ps.Id, SobjectType = objectName, Field = objectName + '.' + fieldName, PermissionsRead = true);
        }
        insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id);
        return u;
    }

    static String tried(String query, String mode) {
        try {
            List<SObject> rows = mode == 'user' ? Database.query(query, AccessLevel.USER_MODE) : Database.query(query);
            return 'rows ' + rows.size();
        } catch (Exception e) {
            return e.getTypeName() + ': ' + e.getMessage();
        }
    }

    @IsTest
    static void parentRefusals() {
        User u = limited('pa', 'Sb_Pick__c', 'Other__c');
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('user ' + tried('SELECT Id, Other__r.Name FROM Sb_Pick__c', 'user'));
            out.add('with user ' + tried('SELECT Id, Other__r.Name FROM Sb_Pick__c WITH USER_MODE', ''));
            out.add('enforced ' + tried('SELECT Id, Other__r.Name FROM Sb_Pick__c WITH SECURITY_ENFORCED', ''));
            out.add('where ' + tried('SELECT Id FROM Sb_Pick__c WHERE Other__r.Name = \'x\'', 'user'));
            out.add('order ' + tried('SELECT Id FROM Sb_Pick__c ORDER BY Other__r.Name', 'user'));
            out.add('id only ' + tried('SELECT Id, Other__c, Other__r.Id FROM Sb_Pick__c', 'user'));
        }
        show(out);
    }

    @IsTest
    static void childRefusals() {
        User u = limited('ch', 'Sb_Nest__c', null);
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('user ' + tried('SELECT Id, (SELECT Id FROM OtherPicks__r) FROM Sb_Nest__c', 'user'));
            out.add('with user ' + tried('SELECT Id, (SELECT Id FROM OtherPicks__r) FROM Sb_Nest__c WITH USER_MODE', ''));
            out.add('enforced ' + tried('SELECT Id, (SELECT Id FROM OtherPicks__r) FROM Sb_Nest__c WITH SECURITY_ENFORCED', ''));
            out.add('semi ' + tried('SELECT Id FROM Sb_Nest__c WHERE Id IN (SELECT Other__c FROM Sb_Pick__c)', 'user'));
            out.add('root ' + tried('SELECT Id FROM Sb_Pick__c', 'user'));
        }
        show(out);
    }
}
