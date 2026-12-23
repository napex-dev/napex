// `$User` in a validation rule is the user of System.runAs: the rule User_Rule of Sb_Rule__c refuses a name `user:<alias>` of another user's alias.
@IsTest
private class Tst_UserRule {
    static User other() {
        User u = new User(
            FirstName = 'Other',
            LastName = 'Ruled',
            Alias = 'urule1',
            Email = 'ruled1@example.com',
            Username = 'ruled1.userrule@example.com.sbx',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
        // In a block of its own: a user and other records do not mix in one transaction. The permission set gives the user the fields of Sb_Rule__c.
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance'].Id);
        }
        return u;
    }

    static Sb_Rule__c named(String alias) {
        return new Sb_Rule__c(Name = 'user:' + alias, Req__c = 'x', ReqPick__c = 'One', Status__c = 'Draft');
    }

    static String ownAlias() {
        return [SELECT Alias FROM User WHERE Id = :UserInfo.getUserId()].Alias;
    }

    @IsTest
    static void insertInsideAndAfter() {
        User u = other();
        String own = ownAlias();
        System.assertEquals(true, Database.insert(named(own), false).isSuccess(), 'own alias before');
        System.assertEquals(false, Database.insert(named(u.Alias), false).isSuccess(), 'their alias before');
        System.runAs(u) {
            Database.SaveResult r = Database.insert(named(own), false);
            System.assertEquals(false, r.isSuccess(), 'own alias inside');
            System.assertEquals('FIELD_CUSTOM_VALIDATION_EXCEPTION | Not this user\'s. | ()', r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields());
            System.assertEquals(true, Database.insert(named(u.Alias), false).isSuccess(), 'their alias inside');
        }
        System.assertEquals(true, Database.insert(named(own), false).isSuccess(), 'own alias after');
        System.assertEquals(false, Database.insert(named(u.Alias), false).isSuccess(), 'their alias after');
    }

    @IsTest
    static void updateInside() {
        User u = other();
        Sb_Rule__c mine = named(ownAlias());
        insert mine;
        System.runAs(u) {
            mine.Req__c = 'y';
            System.assertEquals(false, Database.update(mine, false).isSuccess(), 'a record the rule refuses for this user');
            mine.Name = 'user:' + u.Alias;
            System.assertEquals(true, Database.update(mine, false).isSuccess(), 'renamed to this user');
        }
        mine.Req__c = 'z';
        System.assertEquals(false, Database.update(mine, false).isSuccess(), 'theirs now');
    }

    @IsTest
    static void nestedRunAs() {
        User u = other();
        String own = ownAlias();
        System.runAs(u) {
            System.runAs(new User(Id = [SELECT Id FROM User WHERE Alias = :own LIMIT 1].Id)) {
                System.assertEquals(true, Database.insert(named(own), false).isSuccess(), 'own alias in the inner block');
            }
            System.assertEquals(false, Database.insert(named(own), false).isSuccess(), 'own alias back in the outer block');
        }
    }

    @IsTest
    static void uncaughtInside() {
        User u = other();
        String own = ownAlias();
        System.runAs(u) {
            insert named(own);
        }
    }
}
