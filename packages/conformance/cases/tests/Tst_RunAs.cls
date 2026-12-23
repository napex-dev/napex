@IsTest
private class Tst_RunAs {
    static Integer seq = 0;

    static User newUser(String last, Id profileId) {
        seq++;
        return new User(
            FirstName = 'First' + seq,
            LastName = last,
            Alias = 'ra' + seq,
            Email = last.toLowerCase() + seq + '@example.com',
            Username = last.toLowerCase() + seq + '.runas@example.com.sbx',
            ProfileId = profileId,
            TimeZoneSidKey = 'Europe/Copenhagen',
            LocaleSidKey = 'da_DK',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US'
        );
    }

    static Id adminProfile() {
        return [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
    }

    @IsTest
    static void userIdInsideAndAfter() {
        User u = newUser('Inside', adminProfile());
        insert u;
        Id before = UserInfo.getUserId();
        System.assertNotEquals(u.Id, before);
        System.runAs(u) {
            System.assertEquals(u.Id, UserInfo.getUserId());
        }
        System.assertEquals(before, UserInfo.getUserId());
    }

    @IsTest
    static void gettersInside() {
        User u = newUser('Getters', adminProfile());
        insert u;
        System.runAs(u) {
            System.assertEquals(u.Username, UserInfo.getUserName());
            System.assertEquals(u.ProfileId, UserInfo.getProfileId());
            System.assertEquals(u.FirstName, UserInfo.getFirstName());
            System.assertEquals(u.LastName, UserInfo.getLastName());
            System.assertEquals(u.FirstName + ' ' + u.LastName, UserInfo.getName());
            System.assertEquals(u.Email, UserInfo.getUserEmail());
            System.assertEquals(null, UserInfo.getUserRoleId());
        }
    }

    @IsTest
    static void gettersFollowTheNewestUser() {
        User a = newUser('Alpha', adminProfile());
        User b = newUser('Beta', adminProfile());
        insert new List<User>{ a, b };
        System.runAs(a) {
            System.assertEquals(a.Username, UserInfo.getUserName());
        }
        System.runAs(b) {
            System.assertEquals(b.Username, UserInfo.getUserName());
        }
    }

    @IsTest
    static void organizationIsUnchanged() {
        User u = newUser('Org', adminProfile());
        insert u;
        Id org = UserInfo.getOrganizationId();
        System.runAs(u) {
            System.assertEquals(org, UserInfo.getOrganizationId());
        }
    }

    @IsTest
    static void insertedRecordsDefaultToTheRunAsUser() {
        User u = newUser('Owner', adminProfile());
        insert u;
        Id orig = UserInfo.getUserId();
        Account inside;
        System.runAs(u) {
            inside = new Account(Name = 'inside');
            insert inside;
        }
        Account outside = new Account(Name = 'outside');
        insert outside;
        Account i = [SELECT OwnerId, CreatedById, LastModifiedById FROM Account WHERE Id = :inside.Id];
        Account o = [SELECT OwnerId, CreatedById, LastModifiedById FROM Account WHERE Id = :outside.Id];
        System.assertEquals(u.Id, i.OwnerId);
        System.assertEquals(u.Id, i.CreatedById);
        System.assertEquals(u.Id, i.LastModifiedById);
        System.assertEquals(orig, o.OwnerId);
        System.assertEquals(orig, o.CreatedById);
        System.assertEquals(orig, o.LastModifiedById);
    }

    @IsTest
    static void explicitOwnerIsKept() {
        User u = newUser('Explicit', adminProfile());
        User v = newUser('Other', adminProfile());
        insert new List<User>{ u, v };
        System.runAs(u) {
            Account a = new Account(Name = 'owned', OwnerId = v.Id);
            insert a;
            Account r = [SELECT OwnerId, CreatedById FROM Account WHERE Id = :a.Id];
            System.assertEquals(v.Id, r.OwnerId);
            System.assertEquals(u.Id, r.CreatedById);
        }
    }

    @IsTest
    static void updateChangesLastModifiedOnly() {
        User u = newUser('Updater', adminProfile());
        insert u;
        Id orig = UserInfo.getUserId();
        Account a = new Account(Name = 'upd');
        insert a;
        System.runAs(u) {
            a.Name = 'upd2';
            update a;
        }
        Account r = [SELECT OwnerId, CreatedById, LastModifiedById FROM Account WHERE Id = :a.Id];
        System.assertEquals(orig, r.OwnerId);
        System.assertEquals(orig, r.CreatedById);
        System.assertEquals(u.Id, r.LastModifiedById);
    }

    @IsTest
    static void recordsSurviveTheBlock() {
        User u = newUser('Survivor', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'kept');
        }
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'kept']);
    }

    @IsTest
    static void nestedBlocks() {
        User a = newUser('Outer', adminProfile());
        User b = newUser('Inner', adminProfile());
        insert new List<User>{ a, b };
        Id root = UserInfo.getUserId();
        System.runAs(a) {
            System.assertEquals(a.Id, UserInfo.getUserId());
            System.runAs(b) {
                System.assertEquals(b.Id, UserInfo.getUserId());
                insert new Account(Name = 'deep');
            }
            System.assertEquals(a.Id, UserInfo.getUserId());
            insert new Account(Name = 'shallow');
        }
        System.assertEquals(root, UserInfo.getUserId());
        System.assertEquals(b.Id, [SELECT CreatedById FROM Account WHERE Name = 'deep'].CreatedById);
        System.assertEquals(a.Id, [SELECT CreatedById FROM Account WHERE Name = 'shallow'].CreatedById);
    }

    @IsTest
    static void sameUserTwice() {
        User u = newUser('Twice', adminProfile());
        insert u;
        System.runAs(u) {
            System.runAs(u) {
                System.assertEquals(u.Id, UserInfo.getUserId());
            }
            System.assertEquals(u.Id, UserInfo.getUserId());
        }
    }

    @IsTest
    static void restoredWhenTheBlockThrows() {
        User u = newUser('Thrower', adminProfile());
        insert u;
        Id before = UserInfo.getUserId();
        try {
            System.runAs(u) {
                throw new IllegalArgumentException('boom');
            }
            System.assert(false, 'not reached');
        } catch (IllegalArgumentException e) {
            System.assertEquals('boom', e.getMessage());
        }
        System.assertEquals(before, UserInfo.getUserId());
    }

    @IsTest
    static void restoredWhenAnInnerBlockThrows() {
        User a = newUser('OuterT', adminProfile());
        User b = newUser('InnerT', adminProfile());
        insert new List<User>{ a, b };
        System.runAs(a) {
            try {
                System.runAs(b) {
                    Integer x = 1 / 0;
                }
            } catch (MathException e) {
                System.assertEquals('Divide by 0', e.getMessage());
            }
            System.assertEquals(a.Id, UserInfo.getUserId());
        }
    }

    @IsTest
    static void uncaughtInsideTheBlock() {
        User u = newUser('Uncaught', adminProfile());
        insert u;
        System.runAs(u) {
            throw new IllegalArgumentException('escapes');
        }
    }

    @IsTest
    static void returnsFromAMethodInsideTheBlock() {
        User u = newUser('Returner', adminProfile());
        insert u;
        System.assertEquals(u.Id, idAs(u));
        System.assertNotEquals(u.Id, UserInfo.getUserId());
    }

    static Id idAs(User u) {
        System.runAs(u) {
            return UserInfo.getUserId();
        }
        return null;
    }

    @IsTest
    static void queriedUser() {
        User u = newUser('Queried', adminProfile());
        insert u;
        User q = [SELECT Id FROM User WHERE Id = :u.Id];
        System.runAs(q) {
            System.assertEquals(u.Id, UserInfo.getUserId());
            System.assertEquals(u.Username, UserInfo.getUserName());
        }
    }

    @IsTest
    static void unsavedUser() {
        User u = newUser('Unsaved', adminProfile());
        System.runAs(u) {
            System.assert(true);
        }
    }

    @IsTest
    static void emptyBlock() {
        User u = newUser('Empty', adminProfile());
        insert u;
        Id before = UserInfo.getUserId();
        System.runAs(u) {
        }
        System.assertEquals(before, UserInfo.getUserId());
    }

    @IsTest
    static void mixedDmlAccountThenUser() {
        insert new Account(Name = 'first');
        insert newUser('MixedA', adminProfile());
    }

    @IsTest
    static void mixedDmlUserThenAccount() {
        insert newUser('MixedB', adminProfile());
        insert new Account(Name = 'second');
    }

    @IsTest
    static void mixedDmlSeparatedByRunAs() {
        User u = newUser('Sep', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'in block');
        }
        insert newUser('SepAfter', adminProfile());
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'in block']);
    }

    @IsTest
    static void mixedDmlInsideTheBlock() {
        User u = newUser('InBlock', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'a in block');
            insert newUser('InBlockNew', adminProfile());
        }
    }

    @IsTest
    static void mixedDmlUserFirstInsideTheBlock() {
        User u = newUser('InBlockUF', adminProfile());
        insert u;
        System.runAs(u) {
            insert newUser('InBlockUFNew', adminProfile());
            insert new Account(Name = 'a after user');
        }
    }

    @IsTest
    static void mixedDmlAfterTheBlockOfAnAccountInsert() {
        User u = newUser('AfterBlock', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'before');
        }
        insert new Account(Name = 'after');
        insert newUser('AfterBlockNew', adminProfile());
    }

    @IsTest
    static void mixedDmlUserUpdateThenAccount() {
        User u = newUser('UpdMixed', adminProfile());
        insert u;
        u.Title = 'changed';
        update u;
        insert new Account(Name = 'after update');
    }

    @IsTest
    static void mixedDmlSetupObjectWithoutRunAs() {
        insert new Account(Name = 'acc');
        insert new UserRole(Name = 'Role', DeveloperName = 'Sb_Role');
    }

    @IsTest
    static void mixedDmlNestedBlocks() {
        User a = newUser('NestA', adminProfile());
        User b = newUser('NestB', adminProfile());
        insert new List<User>{ a, b };
        System.runAs(a) {
            insert new Account(Name = 'orig acc');
            System.runAs(b) {
                insert newUser('NestNew', adminProfile());
            }
        }
    }

    static UserRole newRole(String name) {
        return new UserRole(Name = name, DeveloperName = name);
    }

    @IsTest
    static void mixedDmlRoleThenAccount() {
        insert newRole('Sb_RoleFirst');
        insert new Account(Name = 'after role');
    }

    @IsTest
    static void mixedDmlRoleInsideTheBlockAfterAnAccount() {
        User u = newUser('RoleIn', adminProfile());
        insert u;
        insert new Account(Name = 'outside');
        System.runAs(u) {
            insert newRole('Sb_RoleIn');
        }
    }

    @IsTest
    static void mixedDmlRoleOutsideAfterTheBlockOfAnAccount() {
        User u = newUser('RoleOut', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'inside');
        }
        insert newRole('Sb_RoleOut');
    }

    @IsTest
    static void mixedDmlAccountInsideTheBlockAfterARole() {
        User u = newUser('AccIn', adminProfile());
        insert u;
        insert newRole('Sb_RoleBefore');
        System.runAs(u) {
            insert new Account(Name = 'inside');
        }
    }

    @IsTest
    static void mixedDmlRoleInsideTheBlockThenAccountInside() {
        User u = newUser('RoleAcc', adminProfile());
        insert u;
        System.runAs(u) {
            insert newRole('Sb_RoleAcc');
            insert new Account(Name = 'same block');
        }
    }

    @IsTest
    static void mixedDmlRoleInsideAfterAccountInsideTheSameBlock() {
        User u = newUser('AccRole', adminProfile());
        insert u;
        System.runAs(u) {
            insert new Account(Name = 'same block');
            insert newRole('Sb_AccRole');
        }
    }

    @IsTest
    static void mixedDmlRoleAfterTheBlockOfARole() {
        User u = newUser('RoleRole', adminProfile());
        insert u;
        System.runAs(u) {
            insert newRole('Sb_RoleRole1');
        }
        insert new Account(Name = 'after block');
        System.assertEquals(1, [SELECT COUNT() FROM UserRole WHERE DeveloperName = 'Sb_RoleRole1']);
    }

    @IsTest
    static void mixedDmlNestedRoleInInnerBlock() {
        User a = newUser('NestRA', adminProfile());
        User b = newUser('NestRB', adminProfile());
        insert new List<User>{ a, b };
        System.runAs(a) {
            insert new Account(Name = 'outer acc');
            System.runAs(b) {
                insert newRole('Sb_NestRole');
            }
        }
    }

    @IsTest
    static void mixedDmlRoleCaughtThenContinues() {
        insert new Account(Name = 'one');
        try {
            insert newRole('Sb_Caught');
        } catch (DmlException e) {
            System.assert(e.getMessage().contains('MIXED_DML_OPERATION'), e.getMessage());
        }
        insert new Account(Name = 'two');
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void mixedDmlRoleAfterTestStart() {
        insert new Account(Name = 'before start');
        Test.startTest();
        insert newRole('Sb_AfterStart');
        Test.stopTest();
    }

    @IsTest
    static void nullVariable() {
        User u = null;
        System.runAs(u) {
            System.assert(true);
        }
    }

    @IsTest
    static void unsavedUserGetsAnId() {
        User u = newUser('UnsavedId', adminProfile());
        System.runAs(u) {
            System.assertNotEquals(null, UserInfo.getUserId());
            System.assertEquals(u.Username, UserInfo.getUserName());
        }
    }

    @IsTest
    static void unsavedUserKeepsNoId() {
        User u = newUser('UnsavedKeep', adminProfile());
        System.runAs(u) {
            System.assertEquals(null, u.Id);
        }
    }

    @IsTest
    static void unsavedUserIsNotStored() {
        User u = newUser('UnsavedStored', adminProfile());
        System.runAs(u) {
            System.assertEquals(0, [SELECT COUNT() FROM User WHERE Username = :u.Username]);
        }
    }

    @IsTest
    static void unsavedUserAfterTheBlock() {
        User u = newUser('UnsavedAfter', adminProfile());
        Id before = UserInfo.getUserId();
        System.runAs(u) {
            System.assertNotEquals(before, UserInfo.getUserId());
        }
        System.assertEquals(before, UserInfo.getUserId());
        System.assertEquals(0, [SELECT COUNT() FROM User WHERE Username = :u.Username]);
    }

    @IsTest
    static void emptyUserGetsAnId() {
        System.runAs(new User()) {
            System.assertNotEquals(null, UserInfo.getUserId());
        }
    }

    @IsTest
    static void mixedDmlUserWithARoleAfterAnAccount() {
        User helper = newUser('RoleHelper', adminProfile());
        insert helper;
        UserRole r = newRole('Sb_RoleForUser');
        System.runAs(helper) {
            insert r;
        }
        insert new Account(Name = 'before user');
        User u = newUser('WithRole', adminProfile());
        u.UserRoleId = r.Id;
        insert u;
    }

    @IsTest
    static void mixedDmlUserWithARoleBeforeAnAccount() {
        User helper = newUser('RoleHelperB', adminProfile());
        insert helper;
        UserRole r = newRole('Sb_RoleForUserB');
        System.runAs(helper) {
            insert r;
        }
        User u = newUser('WithRoleB', adminProfile());
        u.UserRoleId = r.Id;
        insert u;
        insert new Account(Name = 'after user');
    }

    @IsTest
    static void mixedDmlUserWithoutARoleAfterARole() {
        insert newRole('Sb_RoleThenUser');
        insert newUser('NoRole', adminProfile());
    }

    @IsTest
    static void mixedDmlRoleUpdateThenAccount() {
        UserRole r = newRole('Sb_RoleUpd');
        insert r;
        r.Name = 'Sb_RoleUpd2';
        update r;
        delete r;
        insert new Account(Name = 'after role changes');
    }

    @IsTest
    static void mixedDmlAccountDeleteThenRole() {
        Account a = new Account(Name = 'del');
        insert a;
        delete a;
        insert newRole('Sb_RoleAfterDelete');
    }

    @IsTest
    static void mixedDmlNotAllOrNone() {
        insert new Account(Name = 'first');
        Database.SaveResult r = Database.insert(newRole('Sb_RoleSoft'), false);
        System.assertEquals(false, r.isSuccess());
        System.assertEquals('MIXED_DML_OPERATION', String.valueOf(r.getErrors()[0].getStatusCode()));
        System.assert(r.getErrors()[0].getMessage().startsWith('DML operation on setup object is not permitted'), r.getErrors()[0].getMessage());
    }

    @IsTest
    static void mixedDmlListOfRoles() {
        insert new Account(Name = 'first');
        insert new List<UserRole>{ newRole('Sb_RoleL1'), newRole('Sb_RoleL2') };
    }
}
