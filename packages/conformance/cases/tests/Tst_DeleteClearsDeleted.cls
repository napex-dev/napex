@IsTest
private class Tst_DeleteClearsDeleted {
    @IsTest
    static void lookupOfARecordInTheRecycleBin() {
        Sb_Wf__c parent = new Sb_Wf__c(Name = 'Parent');
        insert as system parent;
        Sb_Wf__c child = new Sb_Wf__c(Name = 'Child', Parent__c = parent.Id);
        insert as system child;
        delete as system child;
        delete as system parent;
        List<String> out = new List<String>();
        out.add('held ' + ([SELECT Parent__c FROM Sb_Wf__c WHERE Id = :child.Id WITH SYSTEM_MODE ALL ROWS].Parent__c != null));
        undelete as system child;
        out.add('child back ' + ([SELECT Parent__c FROM Sb_Wf__c WHERE Id = :child.Id WITH SYSTEM_MODE].Parent__c != null));
        undelete as system parent;
        out.add('parent back ' + ([SELECT Parent__c FROM Sb_Wf__c WHERE Id = :child.Id WITH SYSTEM_MODE].Parent__c != null));
        System.assertEquals('', String.join(out, '; '));
    }
}
