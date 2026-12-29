// An owner that @TestSetup made, read by the test.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_HiddenOwnerSetup {
    static List<String> out = new List<String>();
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
        for (SObject r : Database.query(query)) names.add((String) r.get('Name'));
        out.add(query.substringAfter('ORDER BY ') + ' -> ' + String.join(names, ','));
    }

    static void grouped(String query) {
        try {
            for (SObject r : Database.query(query)) {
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

    static void seedOwners() {
        User u = newUser();
        Id queue = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'].Id;
        Group made = new Group(Name = 'Sbo Made Queue', DeveloperName = 'Sbo_Made_Queue', Type = 'Queue');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert made;
            insert new QueueSobject(QueueId = made.Id, SobjectType = 'Sb_Wf__c');
        }
        Sb_Wf__c mine = new Sb_Wf__c(Name = 'a mine');
        insert mine;
        insert new List<Sb_Wf__c>{
            new Sb_Wf__c(Name = 'b new', OwnerId = u.Id, Parent__c = mine.Id),
            new Sb_Wf__c(Name = 'd queue', OwnerId = queue),
            new Sb_Wf__c(Name = 'e made', OwnerId = made.Id, Parent__c = mine.Id)
        };
    }

    @TestSetup static void make() {
        seedOwners();
    }

    @IsTest static void owners() {
        read('', 'SELECT Name, Owner.Name, Owner.IsActive FROM Sb_Wf__c ORDER BY Name');
        out.add('active ' + Database.countQuery('SELECT COUNT() FROM Sb_Wf__c WHERE Owner.IsActive = true'));
        done();
    }
}
