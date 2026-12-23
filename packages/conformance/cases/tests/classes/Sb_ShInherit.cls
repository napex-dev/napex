// A class of each sharing declaration, each reading and saving Sb_Private__c from its own code (cases tests/Tst_Sharing, Tst_SharingWith).
public inherited sharing class Sb_ShInherit {
    public static Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; }
    public static Integer countSystemMode() { return [SELECT COUNT() FROM Sb_Private__c WITH SYSTEM_MODE]; }
    public static Integer countUserMode() { return [SELECT COUNT() FROM Sb_Private__c WITH USER_MODE]; }
    public static Integer size() { return [SELECT Id FROM Sb_Private__c].size(); }
    public static Integer dynamicSize() { return Database.query('SELECT Id FROM Sb_Private__c').size(); }
    public static Integer countQuery() { return Database.countQuery('SELECT COUNT() FROM Sb_Private__c'); }
    public static Integer byId(Id id) { return [SELECT Id FROM Sb_Private__c WHERE Id = :id].size(); }
    public static String change(Id id) {
        try { update new Sb_Private__c(Id = id, Name = 'changed'); return 'ok'; } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
    }
    public static String erase(Id id) {
        try { delete new Sb_Private__c(Id = id); return 'ok'; } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
    }
    public static String updateAsUser(Id id) {
        try { update as user new Sb_Private__c(Id = id, Name = 'changed'); return 'ok'; } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
    }
    public static String updateAsSystem(Id id) {
        try { update as system new Sb_Private__c(Id = id, Name = 'changed'); return 'ok'; } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
    }
    public static String databaseUpdate(Id id) {
        Database.SaveResult r = Database.update(new Sb_Private__c(Id = id, Name = 'changed'), false);
        return r.isSuccess() ? 'ok' : String.valueOf(r.getErrors()[0].getStatusCode()) + ' ' + r.getErrors()[0].getMessage();
    }
    public static Integer viaWith() { return Sb_ShWith.count(); }
    public static Integer viaWithout() { return Sb_ShWithout.count(); }
    public static Integer viaInherit() { return Sb_ShInherit.count(); }
    public static Integer viaNone() { return Sb_ShNone.count(); }
    public static Integer inner() { return new Nested().count(); }
    public class Nested { public Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; } }
}
