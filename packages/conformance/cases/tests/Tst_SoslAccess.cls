// SOSL as a Minimum Access user with the permission set Sb_ObjOnly (Account readable with Type only; no access to Contact).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SoslAccess {
    static String shown(List<List<SObject>> r) {
        List<String> out = new List<String>();
        for (List<SObject> l : r) {
            List<String> rows = new List<String>();
            for (SObject s : l) rows.add(JSON.serialize(s).replaceAll('"attributes":\\{[^}]*\\},?', '').replaceAll('"Id":"[^"]*",?', ''));
            out.add(l.size() + ':' + String.join(rows, ','));
        }
        return String.join(out, ' ; ');
    }

    @IsTest
    static void userModeAndDefault() {
        Account a = new Account(Name = 'Sosl row', Type = 'Prospect', Industry = 'Banking');
        insert a;
        Contact c = new Contact(LastName = 'Sosl contact', AccountId = a.Id);
        insert c;
        Profile prof = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Sosl', Alias = 'sbso1', Email = 'sbso1@example.com', Username = 'sbso1.sosl@example.com.sbx', ProfileId = prof.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        Test.setFixedSearchResults(new List<Id>{ a.Id, c.Id });
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 user mode ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name, Type), Contact(LastName) WITH USER_MODE])); } catch (Exception e) { out.add('1 user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('2 user mode hidden field ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name, Industry) WITH USER_MODE])); } catch (Exception e) { out.add('2 user mode hidden field ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('3 default ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name, Type), Contact(LastName)])); } catch (Exception e) { out.add('3 default ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('4 default hidden field ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name, Industry)])); } catch (Exception e) { out.add('4 default hidden field ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('5 system mode ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name, Industry), Contact(LastName) WITH SYSTEM_MODE])); } catch (Exception e) { out.add('5 system mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('6 search.query user mode ' + shown(Search.query('FIND \'x\' IN ALL FIELDS RETURNING Account(Name), Contact(LastName) WITH USER_MODE'))); } catch (Exception e) { out.add('6 search.query ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('7 hidden in where ' + shown([FIND 'x' IN ALL FIELDS RETURNING Account(Name WHERE Industry = 'Banking') WITH USER_MODE])); } catch (Exception e) { out.add('7 hidden in where ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
