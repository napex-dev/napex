// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// The record type a record gets when a switched user inserts it without one: a user whose profile marks another default than the administrator's (Sb_RtUser), and one whose profile gives no record type.
// Observations are reported through Assert.fail.
@IsTest
private class Tst_SwitchedUserRecordType {
    static User mk(String alias, String profileName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Rty', Alias = alias, Email = alias + '@example.com', Username = alias + '.rty@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static String typeOf(Id id) {
        Sb_RtDef__c r = [SELECT RecordTypeId, RecordType.DeveloperName FROM Sb_RtDef__c WHERE Id = :id];
        return r.RecordTypeId == null ? 'none' : r.RecordType.DeveloperName;
    }

    static String observe() {
        List<String> out = new List<String>();
        for (Schema.RecordTypeInfo i : Sb_RtDef__c.SObjectType.getDescribe().getRecordTypeInfos()) out.add(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
        out.sort();
        try {
            Sb_RtDef__c r = new Sb_RtDef__c();
            insert r;
            out.add('inserted ' + typeOf(r.Id));
        } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
        out.add('new with defaults ' + (((Sb_RtDef__c) Sb_RtDef__c.SObjectType.newSObject(null, true)).RecordTypeId == null ? 'none' : ((Sb_RtDef__c) Sb_RtDef__c.SObjectType.newSObject(null, true)).RecordTypeId.getSObjectType().getDescribe().getName()));
        return String.join(out, ' | ');
    }

    @IsTest static void otherDefault() {
        User u = mk('rtya', 'Sb_RtUser');
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }

    @IsTest static void noRecordType() {
        User u = mk('rtyb', 'Sb_Custom');
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }

    @IsTest static void administrator() { Assert.fail(observe()); }

    @IsTest static void permissionSetOnly() {
        User u = mk('rtyc', 'Minimum Access - Salesforce');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_RecordTypeDefaults'].Id);
        }
        String s;
        System.runAs(u) {
            List<String> out = new List<String>();
            for (Schema.RecordTypeInfo i : Sb_RtStrict__c.SObjectType.getDescribe().getRecordTypeInfos()) out.add(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
            out.sort();
            try {
                Sb_RtStrict__c r = new Sb_RtStrict__c();
                insert r;
                out.add('inserted ' + [SELECT RecordType.DeveloperName FROM Sb_RtStrict__c WHERE Id = :r.Id].RecordType?.DeveloperName);
            } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            s = String.join(out, ' | ');
        }
        Assert.fail(s);
    }

    @IsTest static void unassignedTypes() {
        Id one = Sb_RtStrict__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_StrictOne').getRecordTypeId();
        User u = mk('rtyd', 'Sb_RtUser');
        String s;
        System.runAs(u) {
            List<String> out = new List<String>();
            for (Schema.RecordTypeInfo i : Sb_RtStrict__c.SObjectType.getDescribe().getRecordTypeInfos()) out.add(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
            out.sort();
            try {
                Sb_RtStrict__c r = new Sb_RtStrict__c();
                insert r;
                out.add('inserted ' + [SELECT RecordType.DeveloperName FROM Sb_RtStrict__c WHERE Id = :r.Id].RecordType?.DeveloperName);
            } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            try { insert new Sb_RtStrict__c(RecordTypeId = one); out.add('named ok'); } catch (DmlException e) { out.add('named ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replace(one, '<id>')); }
            s = String.join(out, ' | ');
        }
        Assert.fail(s);
    }

    @IsTest static void standardUser() {
        User u = mk('rtye', 'Standard User');
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }

    @IsTest static void standardUserWithPermissionSet() {
        User u = mk('rtyf', 'Standard User');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_RecordTypeDefaults'].Id);
        }
        String s;
        System.runAs(u) {
            List<String> out = new List<String>();
            for (Schema.RecordTypeInfo i : Sb_RtStrict__c.SObjectType.getDescribe().getRecordTypeInfos()) out.add(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
            out.sort();
            try {
                Sb_RtStrict__c r = new Sb_RtStrict__c();
                insert r;
                out.add('inserted ' + [SELECT RecordType.DeveloperName FROM Sb_RtStrict__c WHERE Id = :r.Id].RecordType?.DeveloperName);
            } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            s = String.join(out, ' | ');
        }
        Assert.fail(s);
    }
}
