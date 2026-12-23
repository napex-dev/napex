// variant: private-defaults
// Implicit sharing and the role hierarchy on standard objects that are Private: a user who owns an Opportunity, a Case or a Contact on an Account reads the Account (parent implicit), the
// owner of an Account gets what the owner row's Opportunity, Case and Contact levels give on its children (child implicit), a manual Account share's levels, a manager above the owner,
// and the ContactAccessLevel a manual Account share is given. Users are Minimum Access users with Sb_Conformance_Standard. Observations are reported through Assert.fail.
@IsTest
private class Tst_StdImplicit {
    static User mk(String alias, Id role) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Si' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.si@example.com.sbx', ProfileId = p.Id, UserRoleId = role, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            List<PermissionSetAssignment> assigns = new List<PermissionSetAssignment>();
            for (PermissionSet s : [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard']) assigns.add(new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = s.Id));
            insert assigns;
        }
        return u;
    }

    static Id role(String name, Id parent) {
        UserRole r = new UserRole(Name = name, DeveloperName = name.replace(' ', '_'), ParentRoleId = parent);
        System.runAs(new User(Id = UserInfo.getUserId())) { insert r; }
        return r.Id;
    }

    // What the user sees of the records, and the edit and delete access the platform says.
    static String sees(User u, Map<String, Id> records) {
        List<String> out = new List<String>();
        System.runAs(u) {
            for (String label : records.keySet()) {
                Id id = records.get(label);
                String type = String.valueOf(id.getSobjectType());
                Integer n = Database.countQuery('SELECT COUNT() FROM ' + type + ' WHERE Id = :id');
                String a = 'none';
                for (UserRecordAccess r : [SELECT RecordId, HasReadAccess, HasEditAccess FROM UserRecordAccess WHERE UserId = :u.Id AND RecordId = :id]) a = '' + r.HasReadAccess + '/' + r.HasEditAccess;
                out.add(label + ' ' + n + ' ' + a);
            }
        }
        return String.join(out, ', ');
    }

    static String shares(String objectName, Id parent, Map<Id, String> names) {
        List<String> out = new List<String>();
        String levels = objectName == 'Account' ? 'AccountAccessLevel, OpportunityAccessLevel, CaseAccessLevel, ContactAccessLevel' : objectName + 'AccessLevel';
        for (SObject s : Database.query('SELECT RowCause, UserOrGroupId, ' + levels + ' FROM ' + objectName + 'Share WHERE ' + objectName + 'Id = :parent ORDER BY RowCause, UserOrGroupId')) {
            Id who = (Id) s.get('UserOrGroupId');
            List<String> values = new List<String>();
            for (String l : levels.split(', ')) values.add('' + s.get(l));
            out.add(s.get('RowCause') + '/' + (names.containsKey(who) ? names.get(who) : (who == UserInfo.getUserId() ? 'me' : 'other')) + ' ' + values);
        }
        return String.valueOf(out);
    }

    @IsTest static void parentImplicit() {
        User a = mk('sia', null); User b = mk('sib', null); User c = mk('sic', null);
        Account acc = new Account(Name = 'Si Parent');
        insert acc;
        Opportunity o = new Opportunity(Name = 'Si Opp', StageName = 'Prospecting', CloseDate = Date.today(), AccountId = acc.Id, OwnerId = a.Id);
        insert o;
        Case k = new Case(Subject = 'Si Case', AccountId = acc.Id, OwnerId = b.Id);
        insert k;
        Contact ct = new Contact(LastName = 'Si', AccountId = acc.Id, OwnerId = c.Id);
        insert ct;
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b', c.Id => 'c' };
        Map<String, Id> account = new Map<String, Id>{ 'account' => acc.Id };
        List<String> out = new List<String>{ 'opp owner a: ' + sees(a, account) + ' | case owner b: ' + sees(b, account) + ' | contact owner c: ' + sees(c, account) + ' | account rows ' + shares('Account', acc.Id, n) };
        delete o;
        out.add('opportunity deleted: a ' + sees(a, account) + ' rows ' + shares('Account', acc.Id, n));
        k.OwnerId = c.Id;
        update k;
        out.add('case to c: b ' + sees(b, account) + ' rows ' + shares('Account', acc.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void childImplicit() {
        User a = mk('sid', null); User b = mk('sie', null);
        Account acc = new Account(Name = 'Si Mine', OwnerId = a.Id);
        insert acc;
        Opportunity o = new Opportunity(Name = 'Si Opp', StageName = 'Prospecting', CloseDate = Date.today(), AccountId = acc.Id);
        insert o;
        Case k = new Case(Subject = 'Si Case', AccountId = acc.Id);
        insert k;
        Contact ct = new Contact(LastName = 'Si', AccountId = acc.Id);
        insert ct;
        Map<Id, String> n = new Map<Id, String>{ a.Id => 'a', b.Id => 'b' };
        Map<String, Id> children = new Map<String, Id>{ 'opportunity' => o.Id, 'case' => k.Id, 'contact' => ct.Id };
        List<String> out = new List<String>{ 'account owner a: ' + sees(a, children) + ' | b: ' + sees(b, children) };
        insert new AccountShare(AccountId = acc.Id, UserOrGroupId = b.Id, AccountAccessLevel = 'Read', OpportunityAccessLevel = 'Read', CaseAccessLevel = 'None');
        out.add('manual share to b (Account Read, Opportunity Read, Case None): b ' + sees(b, children) + ' | b sees account ' + sees(b, new Map<String, Id>{ 'account' => acc.Id }));
        out.add('opportunity rows ' + shares('Opportunity', o.Id, n) + ' case rows ' + shares('Case', k.Id, n));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void roleHierarchy() {
        Id top = role('Si Top', null);
        Id mid = role('Si Mid', top);
        User boss = mk('sif', top); User rep = mk('sig', mid); User peer = mk('sih', mid);
        Account acc = new Account(Name = 'Si Rep Acct', OwnerId = rep.Id);
        insert acc;
        Opportunity o = new Opportunity(Name = 'Si Opp', StageName = 'Prospecting', CloseDate = Date.today(), AccountId = acc.Id, OwnerId = rep.Id);
        insert o;
        Case k = new Case(Subject = 'Si Case', AccountId = acc.Id, OwnerId = rep.Id);
        insert k;
        Map<String, Id> all = new Map<String, Id>{ 'account' => acc.Id, 'opportunity' => o.Id, 'case' => k.Id };
        Assert.fail('boss: ' + sees(boss, all) + ' | rep: ' + sees(rep, all) + ' | peer: ' + sees(peer, all));
    }

    @IsTest static void contactLevelOfManualShares() {
        User a = mk('sii', null);
        Account acc = new Account(Name = 'Si Levels');
        insert acc;
        List<String> out = new List<String>();
        for (String level : new List<String>{ 'Read', 'Edit', 'None', 'All' }) {
            for (String opp : new List<String>{ 'None', 'Read' }) {
                try {
                    insert new AccountShare(AccountId = acc.Id, UserOrGroupId = a.Id, AccountAccessLevel = level, OpportunityAccessLevel = opp, CaseAccessLevel = 'None');
                    for (AccountShare s : [SELECT AccountAccessLevel, OpportunityAccessLevel, CaseAccessLevel, ContactAccessLevel FROM AccountShare WHERE AccountId = :acc.Id AND RowCause = 'Manual']) out.add(level + '/' + opp + ' -> ' + s.AccountAccessLevel + '/' + s.OpportunityAccessLevel + '/' + s.CaseAccessLevel + '/' + s.ContactAccessLevel);
                    delete [SELECT Id FROM AccountShare WHERE AccountId = :acc.Id AND RowCause = 'Manual'];
                } catch (Exception e) { out.add(level + '/' + opp + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
            }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
