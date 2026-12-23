// A class of API 67 (cases tests/Tst_ApiVersionAccess).
public class Sb_Api67 {
    static String brief(Exception e) { return e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>').substringBefore('. If you'); }
    public static String observe(Id parentId) {
        List<String> out = new List<String>();
        try { out.add('1 query ' + [SELECT Id FROM Sb_Parent__c].size()); } catch (Exception e) { out.add('1 ' + brief(e)); }
        try { out.add('2 field ' + [SELECT State__c FROM Sb_Parent__c WHERE Id = :parentId].size()); } catch (Exception e) { out.add('2 ' + brief(e)); }
        try { insert new Sb_Parent__c(Name = 'made', State__c = 'Open'); out.add('6 insert ok'); } catch (Exception e) { out.add('6 ' + brief(e)); }
        try { out.add('10 records ' + [SELECT COUNT() FROM Sb_Private__c]); } catch (Exception e) { out.add('10 ' + brief(e)); }
        return String.join(out, ' | ');
    }
    public static Integer count() { return [SELECT COUNT() FROM Sb_Private__c]; }
    public static String via53() { return Sb_Api53.sharing(); }
}
