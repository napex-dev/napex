// runAs of a User that was never inserted, with the profile named by a reference, as the SOQL Lib tests do (`Profile = new Profile(Name = 'Minimum Access - Salesforce')`):
// what that user may save and read of Task, and what a user mode query or stripInaccessible does to Task.Type (docs/explanation/design/access.md).
// Task.Type is hidden from every user of this org, so no save here sets it.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_RunAsUnsavedUser {
    static User unsaved(String profileName) {
        return new User(Alias = 'newUser', Email = 'newuser@testorg.com', EmailEncodingKey = 'UTF-8', LastName = 'Testing', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', Profile = new Profile(Name = profileName), TimeZoneSidKey = 'America/Los_Angeles', Username = 'queryselector@testorg.com');
    }

    static List<String> observe() {
        List<String> out = new List<String>();
        try { insert new Task(Subject = 'Test'); out.add('1 insert task ok'); } catch (Exception e) { out.add('1 insert task ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('2 count ' + [SELECT COUNT() FROM Task]); } catch (Exception e) { out.add('2 count ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('3 user mode type ' + [SELECT Type FROM Task WITH USER_MODE LIMIT 1].size()); } catch (Exception e) { out.add('3 user mode type ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('4 user mode subject ' + [SELECT Subject FROM Task WITH USER_MODE].size()); } catch (Exception e) { out.add('4 user mode subject ' + e.getTypeName() + ' ' + e.getMessage()); }
        try {
            List<Task> rows = [SELECT Subject FROM Task];
            SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, rows);
            out.add('5 strip removed ' + d.getRemovedFields());
        } catch (Exception e) { out.add('5 strip ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('6 describe ' + Task.SObjectType.getDescribe().isAccessible() + ' ' + Task.SObjectType.getDescribe().isCreateable() + ' type ' + Task.Type.getDescribe().isAccessible() + ' subject ' + Task.Subject.getDescribe().isAccessible()); } catch (Exception e) { out.add('6 describe ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { out.add('7 account ' + [SELECT COUNT() FROM Account]); } catch (Exception e) { out.add('7 account ' + e.getTypeName() + ' ' + e.getMessage()); }
        try { insert as user new Task(Subject = 'user'); out.add('8 insert as user ok'); } catch (Exception e) { out.add('8 insert as user ' + e.getTypeName() + ' ' + e.getMessage()); }
        return out;
    }

    @IsTest
    static void unsavedMinimumAccess() {
        insert new List<Task>{ new Task(Subject = 'Test'), new Task(Subject = 'Test') };
        List<String> out;
        System.runAs(unsaved('Minimum Access - Salesforce')) { out = observe(); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void unsavedNoProfile() {
        List<String> out;
        User u = unsaved('Minimum Access - Salesforce');
        u.Profile = null;
        System.runAs(u) { out = observe(); }
        Assert.fail(String.join(out, ' | '));
    }
}
