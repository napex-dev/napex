// What the built-in Standard User and Minimum Access profiles may do on standard, custom, custom setting and setup objects (issue #310).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ProfileObjectAccess {
    static final List<String> OBJECTS = new List<String>{
        'Account', 'Contact', 'Opportunity', 'Lead', 'Case', 'Campaign', 'Contract', 'Order', 'Asset', 'Product2', 'Pricebook2', 'Solution',
        'Document', 'ContentVersion', 'Task', 'Event', 'Note', 'Attachment', 'EmailMessage',
        'User', 'Profile', 'ApexClass', 'ApexTrigger', 'ApexPage', 'FlowDefinitionView', 'AsyncApexJob',
        'Sb_Parent__c', 'Sb_Hier__c', 'Sb_List__c'
    };
    static final List<String> FIELDS = new List<String>{
        'Account.Name', 'Account.Industry', 'Contact.Email', 'Task.Subject', 'ApexClass.Body', 'ApexClass.Name', 'Sb_Parent__c.Tier__c'
    };

    static User userWith(String profileName, String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'ProfileAccess', Alias = alias, Email = alias + '@example.com', Username = alias + '.profile@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        insert u;
        return u;
    }

    static String describeAll() {
        Map<String, Schema.SObjectType> all = Schema.getGlobalDescribe();
        List<String> out = new List<String>();
        for (String name : OBJECTS) {
            Schema.SObjectType t = all.get(name.toLowerCase());
            if (t == null) { out.add(name + ' missing'); continue; }
            Schema.DescribeSObjectResult d = t.getDescribe();
            out.add(name + ' r' + (d.isAccessible() ? 1 : 0) + ' c' + (d.isCreateable() ? 1 : 0) + ' u' + (d.isUpdateable() ? 1 : 0) + ' d' + (d.isDeletable() ? 1 : 0));
        }
        for (String path : FIELDS) {
            Schema.SObjectType t = all.get(path.substringBefore('.').toLowerCase());
            Schema.SObjectField f = t == null ? null : t.getDescribe().fields.getMap().get(path.substringAfter('.').toLowerCase());
            if (f == null) { out.add(path + ' missing'); continue; }
            Schema.DescribeFieldResult fd = f.getDescribe();
            out.add(path + ' r' + (fd.isAccessible() ? 1 : 0) + ' u' + (fd.isUpdateable() ? 1 : 0));
        }
        return String.join(out, ' | ');
    }

    // AccountBrand, which Nebula Logger's tests show the built-in profiles cannot read, is not enabled in this org.
    // A Minimum Access user's query of ApexClass fails with "No such column 'Id'", which is not asked here.
    static String queries(Boolean apexClass) {
        List<String> out = new List<String>();
        if (apexClass) {
            try { out.add('q1 ApexClass ' + [SELECT COUNT() FROM ApexClass WHERE Name = 'Sb_NoSuchClass']); } catch (Exception e) { out.add('q1 ApexClass ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('q2 ApexClass user mode ' + [SELECT COUNT() FROM ApexClass WHERE Name = 'Sb_NoSuchClass' WITH USER_MODE]); } catch (Exception e) { out.add('q2 ApexClass user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        try { out.add('q3 Account ' + [SELECT COUNT() FROM Account]); } catch (Exception e) { out.add('q3 Account ' + e.getTypeName() + ' ' + e.getMessage()); }
        // Task.Type is hidden from every user of this org, the administrator too, so the saves leave it out.
        try { insert new Task(Subject = 'plain'); out.add('t1 insert task ok'); } catch (Exception e) { out.add('t1 insert task ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { insert as user new Task(Subject = 'user'); out.add('t2 insert as user task ok'); } catch (Exception e) { out.add('t2 insert as user task ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { update [SELECT Id FROM Task WHERE Subject = 'plain']; out.add('t3 update task ok'); } catch (Exception e) { out.add('t3 update task ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { delete [SELECT Id FROM Task WHERE Subject = 'plain']; out.add('t4 delete task ok'); } catch (Exception e) { out.add('t4 delete task ' + e.getTypeName() + ' ' + e.getMessage()); }
        return String.join(out, ' | ');
    }

    @IsTest
    static void standardUser() {
        User u = userWith('Standard User', 'sbpa1');
        String out;
        System.runAs(u) {
            out = describeAll() + ' || ' + queries(true);
        }
        Assert.fail(out);
    }

    // The Chatter External license has no access to Account or Opportunity: fflib's tests insert such a user and expect the denial.
    @IsTest
    static void chatterExternal() {
        List<Profile> found = [SELECT Id, Name FROM Profile WHERE UserLicense.Name = 'Chatter External'];
        List<String> names = new List<String>();
        for (Profile p : found) names.add(p.Name);
        User u = userWith(found[0].Name, 'sbpa3');
        String out;
        System.runAs(u) {
            out = String.join(names, ',') + ' || ' + describeAll() + ' || ' + queries(false);
        }
        Assert.fail(out);
    }

    static void asProfile(String profileName, String alias) {
        User u = userWith(profileName, alias);
        String out;
        System.runAs(u) {
            out = describeAll() + ' || ' + queries(true);
        }
        Assert.fail(out);
    }

    // The Read Only profile is not in this org (the profile list of the scratch org has none), so it is not recorded: docs/explanation/design/principles.md gives its grants.
    @IsTest static void contractManager() { asProfile('Contract Manager', 'sbpa4'); }
    @IsTest static void marketingUser() { asProfile('Marketing User', 'sbpa5'); }
    @IsTest static void solutionManager() { asProfile('Solution Manager', 'sbpa6'); }

    @IsTest
    static void minimumAccess() {
        User u = userWith('Minimum Access - Salesforce', 'sbpa2');
        String out;
        System.runAs(u) {
            out = describeAll() + ' || ' + queries(false);
        }
        Assert.fail(out);
    }
}
