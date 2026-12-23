@IsTest
private class Tst_DeleteLookupTiming {
    private static void log() {
        for (Sb_Formula__c r : [SELECT Name, Parent__c, IsDeleted FROM Sb_Formula__c WHERE Name LIKE 'Sblp%' WITH SYSTEM_MODE ORDER BY Name ALL ROWS]) {
            Sb_LookupLog.lines.add(r.Name + ' held ' + (r.Parent__c != null) + ' deleted ' + r.IsDeleted);
        }
    }

    @IsTest
    static void whatTriggersSee() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'Sblp');
        insert as system p;
        insert as system new List<Sb_Formula__c>{ new Sb_Formula__c(Name = 'Sblp1', Parent__c = p.Id), new Sb_Formula__c(Name = 'Sblp2', Parent__c = p.Id) };
        delete as system p;
        Sb_LookupLog.lines.add('then');
        log();
        undelete as system p;
        Sb_LookupLog.lines.add('then');
        log();
        System.assertEquals('', String.join(Sb_LookupLog.lines, '; '));
    }
}
