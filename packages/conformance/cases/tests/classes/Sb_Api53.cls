// A class of API 53: its reads and writes, per sharing declaration, inside a test's runAs (cases tests/Tst_ApiVersionAccess). Sb_Api66 and Sb_Api67 run `observe` at their versions.
public class Sb_Api53 {
    static String brief(Exception e) { return e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>').substringBefore('. If you'); }
    public static String observe(Id parentId, Id privateId) {
        List<String> out = new List<String>();
        try { out.add('1 query ' + [SELECT Id FROM Sb_Parent__c].size()); } catch (Exception e) { out.add('1 ' + brief(e)); }
        try { out.add('2 field ' + [SELECT State__c FROM Sb_Parent__c WHERE Id = :parentId].size()); } catch (Exception e) { out.add('2 ' + brief(e)); }
        try { out.add('3 dynamic ' + Database.query('SELECT State__c FROM Sb_Parent__c').size()); } catch (Exception e) { out.add('3 ' + brief(e)); }
        try { out.add('4 standard ' + [SELECT Industry FROM Account].size()); } catch (Exception e) { out.add('4 ' + brief(e)); }
        try { out.add('5 user mode ' + [SELECT State__c FROM Sb_Parent__c WITH USER_MODE].size()); } catch (Exception e) { out.add('5 ' + brief(e)); }
        try { insert new Sb_Parent__c(Name = 'made', State__c = 'Open'); out.add('6 insert ok'); } catch (Exception e) { out.add('6 ' + brief(e)); }
        try { update new Sb_Parent__c(Id = parentId, State__c = 'Open'); out.add('7 update ok'); } catch (Exception e) { out.add('7 ' + brief(e)); }
        try {
            Database.SaveResult r = Database.insert(new Sb_Parent__c(Name = 'partial', State__c = 'Open'), false);
            out.add('8 database insert ' + (r.isSuccess() ? 'ok' : String.valueOf(r.getErrors()[0].getStatusCode())));
        } catch (Exception e) { out.add('8 ' + brief(e)); }
        try { delete new Sb_Parent__c(Id = parentId); out.add('9 delete ok'); } catch (Exception e) { out.add('9 ' + brief(e)); }
        try { out.add('10 records ' + [SELECT COUNT() FROM Sb_Private__c]); } catch (Exception e) { out.add('10 ' + brief(e)); }
        try { update new Sb_Private__c(Id = privateId, Name = 'changed'); out.add('11 private update ok'); } catch (Exception e) { out.add('11 ' + brief(e)); }
        try { out.add('12 describe ' + Sb_Parent__c.SObjectType.getDescribe().isAccessible() + ' ' + Sb_Parent__c.State__c.getDescribe().isAccessible()); } catch (Exception e) { out.add('12 ' + brief(e)); }
        try {
            Test.setFixedSearchResults(new List<Id>{ [SELECT Id FROM Account WITH SYSTEM_MODE LIMIT 1].Id });
            List<List<SObject>> found = [FIND 'seeded' RETURNING Account(Id, Industry)];
            out.add('13 search ' + found[0].size());
        } catch (Exception e) { out.add('13 ' + brief(e)); }
        return String.join(out, ' | ');
    }

    // What still asks for the user's own access in a 53 class: the clauses and statements that name it.
    public static String explicit(Id parentId) {
        List<String> out = new List<String>();
        try { out.add('1 enforced field ' + [SELECT State__c FROM Sb_Parent__c WITH SECURITY_ENFORCED].size()); } catch (Exception e) { out.add('1 ' + brief(e)); }
        try { out.add('2 enforced object ' + [SELECT Id FROM Sb_Parent__c WITH SECURITY_ENFORCED].size()); } catch (Exception e) { out.add('2 ' + brief(e)); }
        try { out.add('3 dynamic enforced ' + Database.query('SELECT Industry FROM Account WITH SECURITY_ENFORCED').size()); } catch (Exception e) { out.add('3 ' + brief(e)); }
        try { insert as user new Sb_Parent__c(Name = 'u', State__c = 'Open'); out.add('4 insert as user ok'); } catch (Exception e) { out.add('4 ' + brief(e)); }
        try { out.add('5 database query user ' + Database.query('SELECT State__c FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('5 ' + brief(e)); }
        try {
            SObjectAccessDecision d = Security.stripInaccessible(AccessType.CREATABLE, new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 's', State__c = 'Open') });
            out.add('6 strip ' + d.getRemovedFields());
        } catch (Exception e) { out.add('6 ' + brief(e)); }
        try { out.add('7 locator ' + Database.getQueryLocator('SELECT State__c FROM Sb_Parent__c').getQuery().length()); } catch (Exception e) { out.add('7 ' + brief(e)); }
        try { out.add('8 count ' + [SELECT COUNT() FROM Sb_Parent__c]); } catch (Exception e) { out.add('8 ' + brief(e)); }
        return String.join(out, ' | ');
    }

    // Deletes by a user with no Delete permission on a public read/write object: of another's record, of their own, and from a `without sharing` class.
    public static String deletes(Id parentId, Id otherId) {
        List<String> out = new List<String>();
        Sb_Parent__c own = new Sb_Parent__c(Name = 'own');
        insert own;
        try { delete own; out.add('1 own ok'); } catch (Exception e) { out.add('1 ' + brief(e)); }
        try { delete new Account(Id = [SELECT Id FROM Account LIMIT 1].Id); out.add('2 account ok'); } catch (Exception e) { out.add('2 ' + brief(e)); }
        out.add('3 without sharing ' + new WithoutSharing().erase(parentId));
        out.add('4 with sharing ' + new WithSharing().erase(otherId));
        return String.join(out, ' | ');
    }

    public static String sharing() {
        return 'none ' + [SELECT COUNT() FROM Sb_Private__c] + ', with ' + new WithSharing().count() + ', without ' + new WithoutSharing().count();
    }

    public static Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; }

    public with sharing class WithSharing {
        public Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; }
        public String erase(Id id) {
            try { delete new Sb_Parent__c(Id = id); return 'ok'; } catch (Exception e) { return Sb_Api53.brief(e); }
        }
    }
    public without sharing class WithoutSharing {
        public Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; }
        public String erase(Id id) {
            try { delete new Sb_Parent__c(Id = id); return 'ok'; } catch (Exception e) { return Sb_Api53.brief(e); }
        }
    }
}
