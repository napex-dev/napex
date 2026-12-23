// Record visibility of Sb_Private__c (owd Private) for users with the permission set Sb_Sharing, in a test class with no sharing keyword (docs/explanation/design/access.md). Classes Sb_ShWith, Sb_ShWithout, Sb_ShInherit, Sb_ShNone are in tests/classes.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_Sharing {
    static List<UserRole> roles() {
        UserRole top = new UserRole(Name = 'ShTop');
        UserRole mid;
        UserRole low;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert top;
            mid = new UserRole(Name = 'ShMid', ParentRoleId = top.Id);
            insert mid;
            low = new UserRole(Name = 'ShLow', ParentRoleId = mid.Id);
            insert low;
        }
        return new List<UserRole>{ top, mid, low };
    }

    static User mk(String alias, Id roleId, List<String> sets) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sh' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.sh@example.com.sbx', ProfileId = p.Id, UserRoleId = roleId, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name IN :sets]) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static String seen(String label, Id id) {
        return label + ' ' + Sb_ShWith.byId(id) + '/' + Sb_ShWithout.byId(id);
    }

    @IsTest
    static void declarations() {
        List<UserRole> r = roles();
        Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
        insert adm;
        User a = mk('shd1', r[2].Id, new List<String>{ 'Sb_Sharing' });
        List<String> out = new List<String>();
        System.runAs(a) {
            Sb_Private__c own = new Sb_Private__c(Name = 'own');
            insert own;
            out.add('1 test class plain ' + [SELECT COUNT() FROM Sb_Private__c]);
            out.add('2 with ' + Sb_ShWith.count() + ' without ' + Sb_ShWithout.count() + ' inherit ' + Sb_ShInherit.count() + ' none ' + Sb_ShNone.count());
            out.add('3 with>with ' + Sb_ShWith.viaWith() + ' with>without ' + Sb_ShWith.viaWithout() + ' with>inherit ' + Sb_ShWith.viaInherit() + ' with>none ' + Sb_ShWith.viaNone());
            out.add('4 without>with ' + Sb_ShWithout.viaWith() + ' without>without ' + Sb_ShWithout.viaWithout() + ' without>inherit ' + Sb_ShWithout.viaInherit() + ' without>none ' + Sb_ShWithout.viaNone());
            out.add('5 inherit>with ' + Sb_ShInherit.viaWith() + ' inherit>without ' + Sb_ShInherit.viaWithout() + ' inherit>inherit ' + Sb_ShInherit.viaInherit() + ' inherit>none ' + Sb_ShInherit.viaNone());
            out.add('6 none>with ' + Sb_ShNone.viaWith() + ' none>without ' + Sb_ShNone.viaWithout() + ' none>inherit ' + Sb_ShNone.viaInherit() + ' none>none ' + Sb_ShNone.viaNone());
            out.add('7 inner with ' + Sb_ShWith.inner() + ' without ' + Sb_ShWithout.inner() + ' inherit ' + Sb_ShInherit.inner() + ' none ' + Sb_ShNone.inner());
            out.add('8 user mode test class ' + [SELECT COUNT() FROM Sb_Private__c WITH USER_MODE] + ' with ' + Sb_ShWith.countUserMode() + ' without ' + Sb_ShWithout.countUserMode() + ' none ' + Sb_ShNone.countUserMode());
            out.add('9 system mode test class ' + [SELECT COUNT() FROM Sb_Private__c WITH SYSTEM_MODE] + ' with ' + Sb_ShWith.countSystemMode() + ' without ' + Sb_ShWithout.countSystemMode() + ' inherit ' + Sb_ShInherit.countSystemMode() + ' none ' + Sb_ShNone.countSystemMode());
            out.add('10 rows with ' + Sb_ShWith.size() + ' dynamic ' + Sb_ShWith.dynamicSize() + ' countQuery ' + Sb_ShWith.countQuery() + ' without ' + Sb_ShWithout.size() + ' dynamic ' + Sb_ShWithout.dynamicSize() + ' countQuery ' + Sb_ShWithout.countQuery());
            out.add('11 by id ' + seen('adm', adm.Id) + ' ' + seen('own', own.Id));
            List<String> names = new List<String>();
            for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) names.add(s.Name);
            out.add('12 test class names ' + names);
            out.add('13 database query user mode ' + Database.query('SELECT Id FROM Sb_Private__c', AccessLevel.USER_MODE).size() + ' system mode ' + Database.query('SELECT Id FROM Sb_Private__c', AccessLevel.SYSTEM_MODE).size());
            out.add('14 aggregate test class ' + [SELECT COUNT(Id) c FROM Sb_Private__c][0].get('c') + ' with-sharing class count ' + Sb_ShWith.count());
        }
        out.add('15 admin ' + [SELECT COUNT() FROM Sb_Private__c] + ' with ' + Sb_ShWith.count() + ' without ' + Sb_ShWithout.count());
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void saves() {
        List<UserRole> r = roles();
        Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
        insert adm;
        User a = mk('shs1', r[2].Id, new List<String>{ 'Sb_Sharing' });
        List<String> out = new List<String>();
        System.runAs(a) {
            Sb_Private__c own = new Sb_Private__c(Name = 'own');
            insert own;
            out.add('1 update foreign with ' + Sb_ShWith.change(adm.Id) + ' | without ' + Sb_ShWithout.change(adm.Id) + ' | inherit ' + Sb_ShInherit.change(adm.Id) + ' | none ' + Sb_ShNone.change(adm.Id));
            out.add('2 update own with ' + Sb_ShWith.change(own.Id) + ' | without ' + Sb_ShWithout.change(own.Id));
            out.add('3 as user foreign in without ' + Sb_ShWithout.updateAsUser(adm.Id) + ' | in with ' + Sb_ShWith.updateAsUser(adm.Id) + ' | in none ' + Sb_ShNone.updateAsUser(adm.Id));
            out.add('4 as system foreign in with ' + Sb_ShWith.updateAsSystem(adm.Id) + ' | in without ' + Sb_ShWithout.updateAsSystem(adm.Id));
            out.add('5 database update allOrNone false in with ' + Sb_ShWith.databaseUpdate(adm.Id) + ' | in without ' + Sb_ShWithout.databaseUpdate(adm.Id));
            out.add('6 delete foreign in with ' + Sb_ShWith.erase(adm.Id) + ' | in without ' + Sb_ShWithout.erase(adm.Id) + ' | in none ' + Sb_ShNone.erase(adm.Id));
            try { update adm; out.add('7 test class update foreign ok'); } catch (Exception e) { out.add('7 test class update foreign ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { update as user adm; out.add('8 test class update as user foreign ok'); } catch (Exception e) { out.add('8 test class update as user foreign ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void savesUserMode() {
        List<UserRole> r = roles();
        Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
        insert adm;
        User a = mk('shs2', r[2].Id, new List<String>{ 'Sb_Sharing' });
        List<String> out = new List<String>();
        System.runAs(a) {
            try { Database.update(adm, AccessLevel.USER_MODE); out.add('9 database update user mode ok'); } catch (Exception e) { out.add('9 database update user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.delete(adm.Id, AccessLevel.USER_MODE); out.add('10 database delete user mode ok'); } catch (Exception e) { out.add('10 database delete user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { upsert as user new List<Sb_Private__c>{ new Sb_Private__c(Id = adm.Id, Name = 'up') }; out.add('11 upsert as user ok'); } catch (Exception e) { out.add('11 upsert as user ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { undelete as user new List<Sb_Private__c>{ new Sb_Private__c(Id = adm.Id) }; out.add('12 undelete as user ok'); } catch (Exception e) { out.add('12 undelete as user ' + e.getTypeName() + ' ' + e.getMessage()); }
            Sb_Private__c gone = new Sb_Private__c(Name = 'gone');
            insert gone;
            delete gone;
            try { undelete as user gone; out.add('13 undelete own as user ok'); } catch (Exception e) { out.add('13 undelete own as user ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.undelete(gone.Id, true, AccessLevel.USER_MODE); out.add('14 database undelete again ok'); } catch (Exception e) { out.add('14 database undelete again ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        out.add('15 admin sees name ' + [SELECT Name FROM Sb_Private__c WHERE Id = :adm.Id].Name);
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void restores() {
        List<UserRole> r = roles();
        User a = mk('shu1', r[2].Id, new List<String>{ 'Sb_Sharing' });
        User m = mk('shu2', r[1].Id, new List<String>{ 'Sb_Sharing' });
        Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
        Sb_Private__c mine = new Sb_Private__c(Name = 'mine', OwnerId = a.Id);
        Sb_Private__c theirs = new Sb_Private__c(Name = 'theirs', OwnerId = a.Id);
        insert new List<Sb_Private__c>{ adm, mine, theirs };
        delete new List<Sb_Private__c>{ adm, mine, theirs };
        List<String> out = new List<String>();
        System.runAs(a) {
            out.add('1 a restore foreign in with ' + Sb_ShRestore.restore(adm.Id) + ' | in without ' + Sb_ShRestoreWithout.restore(adm.Id));
            out.add('2 a restore own (owner a, deleted by admin) in with ' + Sb_ShRestore.restore(mine.Id));
            out.add('3 a restore own user mode ' + Sb_ShRestore.restoreUser(theirs.Id));
        }
        System.runAs(m) {
            out.add('4 m (above a) restore a record of a in with ' + Sb_ShRestore.restore(mine.Id));
        }
        out.add('5 rows now ' + [SELECT COUNT() FROM Sb_Private__c]);
        System.runAs(a) {
            Sb_Private__c x = new Sb_Private__c(Name = 'x');
            Sb_Private__c y = new Sb_Private__c(Name = 'y');
            insert new List<Sb_Private__c>{ x, y };
            delete new List<Sb_Private__c>{ x, y };
            out.add('6 a deletes own then restores in with ' + Sb_ShRestore.restore(x.Id) + ' | user mode ' + Sb_ShRestore.restoreUser(y.Id));
        }
        Sb_Private__c z = new Sb_Private__c(Name = 'z', OwnerId = a.Id);
        insert z;
        delete z;
        System.runAs(a) { out.add('7 owner a, deleted by admin, restored by a in with ' + Sb_ShRestore.restore(z.Id)); }
        System.runAs(m) { out.add('8 m after a deleted own... ' + Sb_ShRestore.restore(z.Id)); }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void shares() {
        List<UserRole> r = roles();
        User a = mk('shr1', r[2].Id, new List<String>{ 'Sb_Sharing' });
        User m = mk('shr2', r[1].Id, new List<String>{ 'Sb_Sharing' });
        List<Sb_Private__c> recs = new List<Sb_Private__c>();
        for (Integer i = 0; i < 8; i++) recs.add(new Sb_Private__c(Name = 'r' + i));
        insert recs;
        Group pub = new Group(Name = 'ShPub', DeveloperName = 'ShPub', Type = 'Regular');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert pub;
            insert new GroupMember(GroupId = pub.Id, UserOrGroupId = a.Id);
        }
        Id lowRoleGroup = [SELECT Id FROM Group WHERE Type = 'Role' AND RelatedId = :r[2].Id].Id;
        Id midSubGroup = [SELECT Id FROM Group WHERE Type = 'RoleAndSubordinates' AND RelatedId = :r[1].Id].Id;
        Id lowSubGroup = [SELECT Id FROM Group WHERE Type = 'RoleAndSubordinates' AND RelatedId = :r[2].Id].Id;
        List<String> out = new List<String>();
        out.add('0 groups lowRole ' + (lowRoleGroup != null) + ' mid sub ' + (midSubGroup != null));
        insert new Sb_Private__Share(ParentId = recs[0].Id, UserOrGroupId = a.Id, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = recs[1].Id, UserOrGroupId = a.Id, AccessLevel = 'Edit');
        insert new Sb_Private__Share(ParentId = recs[2].Id, UserOrGroupId = pub.Id, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = recs[3].Id, UserOrGroupId = lowRoleGroup, AccessLevel = 'Edit');
        insert new Sb_Private__Share(ParentId = recs[4].Id, UserOrGroupId = midSubGroup, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = recs[5].Id, UserOrGroupId = a.Id, AccessLevel = 'Edit', RowCause = 'Sb_Reason__c');
        insert new Sb_Private__Share(ParentId = recs[6].Id, UserOrGroupId = lowSubGroup, AccessLevel = 'Read');
        insert new Sb_Private__Share(ParentId = recs[7].Id, UserOrGroupId = a.Id, AccessLevel = 'Read');
        delete [SELECT Id FROM Sb_Private__Share WHERE ParentId = :recs[7].Id AND UserOrGroupId = :a.Id];
        System.runAs(a) {
            List<String> sees = new List<String>();
            for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) sees.add(s.Name);
            out.add('1 a plain test class ' + sees);
            sees = new List<String>();
            Database.QueryLocator ql = Database.getQueryLocator('SELECT Name FROM Sb_Private__c ORDER BY Name');
            for (Sb_Private__c s : Database.query('SELECT Name FROM Sb_Private__c ORDER BY Name')) sees.add(s.Name);
            out.add('2 a dynamic test class ' + sees);
            sees = new List<String>();
            for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) sees.add(s.Name + ':' + Sb_ShWith.change(s.Id));
            out.add('3 a update through with sharing ' + sees);
            out.add('4 a with ' + Sb_ShWith.count() + ' without ' + Sb_ShWithout.count() + ' user mode ' + Sb_ShWithout.countUserMode());
            out.add('5 r0 read share edit ' + Sb_ShWith.change(recs[0].Id) + ' | r1 edit share ' + Sb_ShWith.change(recs[1].Id) + ' | r5 apex reason ' + Sb_ShWith.change(recs[5].Id));
        }
        System.runAs(m) {
            List<String> sees = new List<String>();
            for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) sees.add(s.Name);
            out.add('6 m (mid role) ' + sees + ' with ' + Sb_ShWith.count());
        }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void hierarchy() {
        List<UserRole> r = roles();
        User top = mk('shh1', r[0].Id, new List<String>{ 'Sb_Sharing' });
        User mid = mk('shh2', r[1].Id, new List<String>{ 'Sb_Sharing' });
        User low = mk('shh3', r[2].Id, new List<String>{ 'Sb_Sharing' });
        User none = mk('shh4', null, new List<String>{ 'Sb_Sharing' });
        Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
        insert adm;
        Sb_Private__c lows = new Sb_Private__c(Name = 'lows', OwnerId = low.Id);
        insert lows;
        Sb_Private__c mids = new Sb_Private__c(Name = 'mids', OwnerId = mid.Id);
        insert mids;
        Sb_Private__c nones = new Sb_Private__c(Name = 'nones', OwnerId = none.Id);
        insert nones;
        List<String> out = new List<String>();
        for (User u : new List<User>{ top, mid, low, none }) {
            System.runAs(u) {
                List<String> sees = new List<String>();
                for (Sb_Private__c s : [SELECT Name FROM Sb_Private__c ORDER BY Name]) sees.add(s.Name);
                out.add(u.Alias + ' test class ' + sees + ' with ' + Sb_ShWith.count() + ' without ' + Sb_ShWithout.count() + ' update lows ' + Sb_ShWith.change(lows.Id) + ' update mids ' + Sb_ShWith.change(mids.Id));
            }
        }
        lows.OwnerId = none.Id;
        update lows;
        System.runAs(low) { out.add('after owner change low sees ' + Sb_ShWith.count()); }
        System.runAs(none) { out.add('after owner change none sees ' + Sb_ShWith.count()); }
        System.runAs(top) { out.add('after owner change top sees ' + Sb_ShWith.count()); }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }

    @IsTest
    static void viewAndModifyAll() {
        List<UserRole> r = roles();
        User plain = mk('shv0', null, new List<String>{ 'Sb_Sharing' });
        User view = mk('shv1', null, new List<String>{ 'Sb_Sharing', 'Sb_ShareViewAll' });
        User all = mk('shv2', null, new List<String>{ 'Sb_Sharing', 'Sb_ShareModAll' });
        User data = mk('shv3', null, new List<String>{ 'Sb_ShareViewAllData' });
        List<String> out = new List<String>();
        for (User u : new List<User>{ plain, view, all, data }) {
            Sb_Private__c adm = new Sb_Private__c(Name = 'adm');
            insert adm;
            System.runAs(u) {
                out.add(u.Alias + ' with ' + Sb_ShWith.count() + ' user mode ' + Sb_ShWith.countUserMode() + ' update ' + Sb_ShWith.change(adm.Id) + ' | delete ' + Sb_ShWith.erase(adm.Id) + ' | as user ' + Sb_ShWithout.updateAsUser(adm.Id));
            }
        }
        Assert.fail(String.join(out, ' | ').replaceAll('[a-zA-Z0-9]{15,18}', '<id>'));
    }
}
