@IsTest
private class Tst_DeleteClearsLookups {
    @IsTest
    static void activityAndCustomLookups() {
        Account a = new Account(Name = 'Sb');
        insert as system a;
        Task t = new Task(Subject = 'Sb', Sb_Account__c = a.Id);
        insert as system t;
        Sb_Wf__c parent = new Sb_Wf__c(Name = 'Parent');
        insert as system parent;
        Sb_Wf__c child = new Sb_Wf__c(Name = 'Child', Parent__c = parent.Id);
        insert as system child;
        delete as system parent;
        delete as system a;
        List<String> out = new List<String>();
        out.add('custom ' + [SELECT Parent__c FROM Sb_Wf__c WHERE Id = :child.Id WITH SYSTEM_MODE].Parent__c);
        out.add('task deleted ' + [SELECT IsDeleted FROM Task WHERE Id = :t.Id WITH SYSTEM_MODE ALL ROWS].IsDeleted);
        out.add('task lookup held ' + ([SELECT Sb_Account__c FROM Task WHERE Id = :t.Id WITH SYSTEM_MODE ALL ROWS].Sb_Account__c != null));
        undelete as system parent;
        out.add('custom after undelete ' + ([SELECT Parent__c FROM Sb_Wf__c WHERE Id = :child.Id WITH SYSTEM_MODE].Parent__c == parent.Id));
        System.assertEquals('', String.join(out, '; '));
    }

    @IsTest
    static void standardLookups() {
        Account a = new Account(Name = 'Sb');
        insert a;
        Account child = new Account(Name = 'Child', ParentId = a.Id);
        insert child;
        delete a;
        System.assertEquals(null, [SELECT ParentId FROM Account WHERE Id = :child.Id].ParentId);
    }
}
