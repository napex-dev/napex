// Which share rows of a custom object are refused because its organization-wide default already gives the level: by level, by who gets it (an internal user, a public group, a role, everyone inside) and by
// the object's defaults (Sb_Parent__c: read/write inside, private outside; Sb_Readonly__c: read only for both; Sb_Private__c: private). Observations are reported through Assert.fail (case dml/358 has the groups in anonymous Apex).
@IsTest
private class Tst_TrivialShares {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User'];
        User u = new User(LastName = 'Ts' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.ts@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static String save(SObject row) {
        Database.SaveResult r = Database.insert(row, false);
        String line = '' + r.isSuccess();
        for (Database.Error e : r.getErrors()) line += ' ' + e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields();
        return line;
    }

    // A record of each object, shared at each level; a new record for each level, so that no row repeats a stored one.
    static String run(Id who) {
        List<String> out = new List<String>();
        for (String level : new List<String>{ 'Read', 'Edit' }) {
            Sb_Parent__c open = new Sb_Parent__c(Name = 'o');
            insert open;
            Sb_Readonly__c ro = new Sb_Readonly__c(Name = 'r');
            insert ro;
            Sb_Private__c priv = new Sb_Private__c(Name = 'p');
            insert priv;
            out.add('open ' + level + ' ' + save(new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = who, AccessLevel = level)));
            out.add('readonly ' + level + ' ' + save(new Sb_Readonly__Share(ParentId = ro.Id, UserOrGroupId = who, AccessLevel = level)));
            out.add('private ' + level + ' ' + save(new Sb_Private__Share(ParentId = priv.Id, UserOrGroupId = who, AccessLevel = level)));
        }
        return String.join(out, ' | ');
    }

    @IsTest static void internalUser() {
        Assert.fail(run(mk('tsa').Id));
    }

    @IsTest static void owner() {
        Assert.fail(run(UserInfo.getUserId()));
    }

    @IsTest static void publicGroup() {
        Assert.fail(run([SELECT Id FROM Group WHERE DeveloperName = 'Sb_ShRuleTo'].Id));
    }

    @IsTest static void roleGroup() {
        UserRole role = new UserRole(Name = 'Ts Role', DeveloperName = 'Ts_Role');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert role; }
        Assert.fail(run([SELECT Id FROM Group WHERE RelatedId = :role.Id AND Type = 'Role'].Id));
    }

    @IsTest static void everyoneInside() {
        Assert.fail(run([SELECT Id FROM Group WHERE Type = 'Organization'].Id));
    }

    @IsTest static void allLevelToAUser() {
        User u = mk('tsb');
        Sb_Parent__c open = new Sb_Parent__c(Name = 'o');
        insert open;
        Assert.fail(save(new Sb_Parent__Share(ParentId = open.Id, UserOrGroupId = u.Id, AccessLevel = 'All')));
    }

    @IsTest static void updateDownToTheDefault() {
        User u = mk('tsc');
        Sb_Readonly__c ro = new Sb_Readonly__c(Name = 'r');
        insert ro;
        insert new Sb_Readonly__Share(ParentId = ro.Id, UserOrGroupId = u.Id, AccessLevel = 'Edit');
        Sb_Readonly__Share s = [SELECT Id, AccessLevel FROM Sb_Readonly__Share WHERE ParentId = :ro.Id AND UserOrGroupId = :u.Id];
        s.AccessLevel = 'Read';
        Database.SaveResult r = Database.update(s, false);
        String line = '' + r.isSuccess();
        for (Database.Error e : r.getErrors()) line += ' ' + e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields();
        Assert.fail(line);
    }
}
