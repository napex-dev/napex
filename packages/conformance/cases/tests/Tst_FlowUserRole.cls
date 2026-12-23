@IsTest
private class Tst_FlowUserRole {
    static Integer seq = 0;

    static User newUser(String last, Id roleId) {
        seq++;
        return new User(
            FirstName = 'First' + seq,
            LastName = last,
            Alias = 'fr' + seq,
            Email = last.toLowerCase() + seq + '@example.com',
            Username = last.toLowerCase() + seq + '.flowrole@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            UserRoleId = roleId,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    // The new users are administrators with no field access of their own: the conformance permission set gives it.
    static void grant(List<User> users) {
        Id ps = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance'].Id;
        List<PermissionSetAssignment> rows = new List<PermissionSetAssignment>();
        for (User u : users) rows.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps));
        insert rows;
    }

    // $UserRole in a before-save flow: the Decision and the assignments read the running user's role.
    @IsTest
    static void roleOfTheRunAsUser() {
        UserRole boss = new UserRole(Name = 'Flow Role Boss', DeveloperName = 'Sb_FlowRoleBoss');
        UserRole other = new UserRole(Name = 'Flow Role Other', DeveloperName = 'Sb_FlowRoleOther');
        insert new List<UserRole>{ boss, other };
        User a = newUser('RoleA', boss.Id);
        User b = newUser('RoleB', other.Id);
        insert new List<User>{ a, b };
        grant(new List<User>{ a, b });
        System.runAs(a) {
            Sb_Flow__c r = new Sb_Flow__c(Name = 'x', Mode__c = 'roleread');
            insert r;
            r = [SELECT Name, Note__c, Score__c FROM Sb_Flow__c WHERE Id = :r.Id];
            System.assertEquals('Sb_FlowRoleBoss', r.Note__c);
            System.assertEquals('Flow Role Boss', r.Name);
            System.assertEquals(1, r.Score__c);
        }
        System.runAs(b) {
            Sb_Flow__c r = new Sb_Flow__c(Name = 'x', Mode__c = 'roleread');
            insert r;
            r = [SELECT Name, Note__c, Score__c FROM Sb_Flow__c WHERE Id = :r.Id];
            System.assertEquals('Sb_FlowRoleOther', r.Note__c);
            System.assertEquals('Flow Role Other', r.Name);
            System.assertEquals(null, r.Score__c);
        }
    }

    @IsTest
    static void noRoleReadsNull() {
        User c = newUser('NoRole', null);
        insert c;
        grant(new List<User>{ c });
        System.runAs(c) {
            Sb_Flow__c r = new Sb_Flow__c(Name = 'x', Mode__c = 'roleread');
            insert r;
            r = [SELECT Name, Note__c, Score__c FROM Sb_Flow__c WHERE Id = :r.Id];
            System.assertEquals(null, r.Note__c);
            System.assertEquals(null, r.Score__c);
            System.debug('name [' + r.Name + ']');
        }
    }
}
