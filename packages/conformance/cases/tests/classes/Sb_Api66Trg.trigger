// A trigger of API 66 (case tests/Tst_NpspApiVersionTrigger): what its own statements may do for a user with no access. It runs for that case's records only.
trigger Sb_Api66Trg on Sb_Parent__c (before insert) {
    for (Sb_Parent__c r : Trigger.new) {
        if (r.Name != 'sb api trigger') continue;
        List<String> out = new List<String>();
        out.add('0 class with no sharing keyword ' + Sb_ShNone.countSystemMode());
        try { out.add('1 query ' + [SELECT COUNT() FROM Sb_Private__c WHERE Name = 'sb hidden']); } catch (Exception e) { out.add('1 ' + e.getTypeName() + ' ' + e.getMessage().substringBefore('. If you')); }
        try { out.add('2 field ' + [SELECT State__c FROM Sb_Parent__c WHERE Name = 'sb seeded'].size()); } catch (Exception e) { out.add('2 ' + e.getTypeName() + ' ' + e.getMessage().substringBefore('. If you')); }
        try { insert new Sb_Private__c(Name = 'sb made by trigger'); out.add('3 insert ok'); } catch (Exception e) { out.add('3 ' + e.getTypeName() + ' ' + e.getMessage().substringBefore('. If you')); }
        r.addError(String.join(out, ' | '));
    }
}
