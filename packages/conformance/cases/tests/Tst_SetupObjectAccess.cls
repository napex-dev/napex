// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// What a user of a custom profile of source (Sb_Custom) and a Minimum Access user with a permission set may do on User, Profile, Task and Event: describe flags, user mode queries and saves. Observations are reported through Assert.fail.
@IsTest
private class Tst_SetupObjectAccess {
    static User mk(String alias, String profileName, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'So', Alias = alias, Email = alias + '@example.com', Username = alias + '.so@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN :sets]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String said(Exception e) {
        return e.getTypeName() + ' ' + e.getMessage().replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{15}\\b', '<id18>').replaceAll('\\b00[0-9a-zA-Z][a-zA-Z0-9]{12}\\b', '<id15>');
    }

    static String query(String soql) {
        try { return String.valueOf(Database.countQuery(soql, AccessLevel.USER_MODE)); } catch (Exception e) { return said(e); }
    }

    static String dml(String what, SObject row) {
        try {
            if (what == 'insert') Database.insert(row, AccessLevel.USER_MODE);
            else if (what == 'update') Database.update(row, AccessLevel.USER_MODE);
            else Database.delete(row, AccessLevel.USER_MODE);
            return 'ok';
        } catch (Exception e) { return said(e); }
    }

    static String observe(User u) {
        User other = mk('soz', 'Minimum Access - Salesforce', new List<String>());
        Task kept = new Task(Subject = 'kept', OwnerId = u.Id);
        Event held = new Event(Subject = 'held', OwnerId = u.Id, DurationInMinutes = 30, ActivityDateTime = Datetime.newInstance(2024, 3, 5, 10, 0, 0));
        insert new List<SObject>{ kept, held };
        List<String> out = new List<String>();
        System.runAs(u) {
            for (Schema.SObjectType t : new List<Schema.SObjectType>{ User.SObjectType, Profile.SObjectType, Task.SObjectType, Event.SObjectType }) {
                Schema.DescribeSObjectResult d = t.getDescribe();
                out.add(d.getName() + ' ' + d.isAccessible() + '/' + d.isCreateable() + '/' + d.isUpdateable() + '/' + d.isDeletable());
            }
            out.add('users ' + query('SELECT COUNT() FROM User WHERE Id = \'' + other.Id + '\''));
            out.add('profiles ' + query('SELECT COUNT() FROM Profile WHERE Name = \'Standard User\''));
            out.add('tasks ' + query('SELECT COUNT() FROM Task WHERE Subject = \'kept\''));
            out.add('events ' + query('SELECT COUNT() FROM Event WHERE Subject = \'held\''));
            out.add('update self ' + dml('update', new User(Id = u.Id, Title = 'x')));
            out.add('update other ' + dml('update', new User(Id = other.Id, Title = 'x')));
            out.add('insert task ' + dml('insert', new Task(Subject = 'new')));
            out.add('update task ' + dml('update', new Task(Id = kept.Id, Subject = 'kept')));
            out.add('delete task ' + dml('delete', new Task(Id = kept.Id)));
            out.add('insert event ' + dml('insert', new Event(Subject = 'new', DurationInMinutes = 30, ActivityDateTime = Datetime.newInstance(2024, 3, 6, 10, 0, 0))));
            out.add('update event ' + dml('update', new Event(Id = held.Id, Subject = 'held')));
            out.add('delete event ' + dml('delete', new Event(Id = held.Id)));
        }
        return String.join(out, ' | ');
    }

    static String profileSeen(User u) {
        String own;
        System.runAs(u) {
            Schema.DescribeSObjectResult d = Profile.SObjectType.getDescribe();
            own = d.isAccessible() + '/' + d.isCreateable() + '/' + d.isUpdateable() + '/' + d.isDeletable() + ' count ' + query('SELECT COUNT() FROM Profile WHERE Name = \'Standard User\'');
            try {
                List<User> me = Database.query('SELECT Profile.Name FROM User WHERE Id = \'' + u.Id + '\'', AccessLevel.USER_MODE);
                own += ' parent ' + me[0].Profile.Name;
            } catch (Exception e) { own += ' parent ' + said(e); }
        }
        return own;
    }

    @IsTest static void profileWithoutViewSetup() { Assert.fail(profileSeen(mk('soc', 'Sb_Custom', new List<String>()))); }
    @IsTest static void profileWithViewSetup() {
        PermissionSet s = new PermissionSet(Name = 'Sb_So_Setup', Label = 'Sb So Setup', PermissionsViewSetup = true, PermissionsViewRoles = true);
        System.runAs(new User(Id = UserInfo.getUserId())) { insert s; }
        Assert.fail(profileSeen(mk('sod', 'Sb_Custom', new List<String>{ 'Sb_So_Setup' })));
    }
    @IsTest static void customProfile() { Assert.fail(observe(mk('soa', 'Sb_Custom', new List<String>()))); }
    @IsTest static void minimumAccessWithSharing() { Assert.fail(observe(mk('sob', 'Minimum Access - Salesforce', new List<String>{ 'Sb_Sharing' }))); }
}
