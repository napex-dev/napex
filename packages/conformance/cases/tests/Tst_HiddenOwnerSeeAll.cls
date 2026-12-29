// The owner reads of tests/Tst_HiddenOwner by a test that sees the data from before it.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest(SeeAllData=true)
private class Tst_HiddenOwnerSeeAll {
    static List<String> out = new List<String>();
    static List<Id> made = new List<Id>();
    static final List<String> FIELDS = new List<String>{ 'Id', 'Name', 'Type', 'FirstName', 'LastName', 'Title', 'Phone', 'Email', 'Alias', 'Username', 'NameOrAlias', 'IsActive', 'ProfileId', 'UserRoleId', 'RecordTypeId' };

    static String shown(String field, Object v) {
        if (v == null) return 'null';
        return field.endsWith('Id') || (v instanceof String && field != 'Type') ? 'set' : String.valueOf(v);
    }

    static String parentOf(SObject r, String relationship) {
        SObject p = r.getSObject(relationship);
        if (p == null) return 'no parent';
        List<String> parts = new List<String>();
        for (String f : p.getPopulatedFieldsAsMap().keySet()) parts.add(f + '=' + shown(f, p.get(f)));
        parts.sort();
        return String.join(parts, ',');
    }

    static void read(String label, String query) {
        try {
            for (SObject r : Database.query(query)) out.add(label + ' ' + r.get('Name') + ': ' + parentOf(r, 'Owner'));
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    static void count(String cond) {
        out.add(cond + ' -> ' + Database.countQuery('SELECT COUNT() FROM Sb_Wf__c WHERE ' + cond));
    }

    static void ordered(String query) {
        List<String> names = new List<String>();
        for (SObject r : Database.queryWithBinds(query, new Map<String, Object>{ 'rows' => made }, AccessLevel.SYSTEM_MODE)) names.add((String) r.get('Name'));
        out.add(query.substringAfter('ORDER BY ') + ' -> ' + String.join(names, ','));
    }

    static void grouped(String query) {
        try {
            for (SObject r : Database.queryWithBinds(query, new Map<String, Object>{ 'rows' => made }, AccessLevel.SYSTEM_MODE)) {
                Map<String, Object> m = r.getPopulatedFieldsAsMap();
                List<String> parts = new List<String>();
                for (String key : m.keySet()) {
                    Object v = m.get(key);
                    parts.add(key + '=' + (v == UserInfo.getName() ? 'me' : String.valueOf(v)));
                }
                parts.sort();
                out.add(String.join(parts, ','));
            }
        } catch (Exception e) {
            out.add(e.getTypeName() + ': ' + e.getMessage());
        }
    }

    static void done() {
        Assert.fail(String.join(out, ' | '));
    }

    static User newUser() {
        Id profile = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
        User u = new User(FirstName = 'Nina', LastName = 'Sbo', Alias = 'sbown', Title = 'Chief', Phone = '555', Email = 'sbo@example.com', Username = 'hidden.owner@example.com.sbx', ProfileId = profile, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    @IsTest static void owners() {
        User u = newUser();
        Id queue = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'].Id;
        List<Sb_Wf__c> rows = new List<Sb_Wf__c>{
            new Sb_Wf__c(Name = 'a mine'),
            new Sb_Wf__c(Name = 'b new', OwnerId = u.Id),
            new Sb_Wf__c(Name = 'd queue', OwnerId = queue)
        };
        insert rows;
        for (Sb_Wf__c r : rows) made.add(r.Id);
        for (Sb_Wf__c r : [SELECT Name, Owner.Name, Owner.IsActive, Owner.Type, Owner.Username, Owner.LastName, Owner.ProfileId FROM Sb_Wf__c WHERE Id IN :rows ORDER BY Name]) out.add(r.Name + ': ' + parentOf(r, 'Owner'));
        out.add('active ' + [SELECT COUNT() FROM Sb_Wf__c WHERE Id IN :rows AND Owner.IsActive = true]);
        ordered('SELECT Name FROM Sb_Wf__c WHERE Id IN :rows ORDER BY Owner.IsActive, Name');
        grouped('SELECT Owner.IsActive a, COUNT(Id) c FROM Sb_Wf__c WHERE Id IN :rows GROUP BY Owner.IsActive ORDER BY Owner.IsActive');
        done();
    }
}
