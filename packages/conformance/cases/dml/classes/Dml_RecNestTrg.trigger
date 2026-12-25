trigger Dml_RecNestTrg on Sb_Rec__c (before update, after update) {
    for (Sb_Rec__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbnest ')) continue;
        if (Trigger.isBefore && r.Note__c == 'outer' && !Dml_RecNest.done) {
            Dml_RecNest.done = true;
            if (r.Mode__c == 'nestself') Dml_RecNest.resave(r.Id, 'inner');
            if (r.Mode__c == 'nestvia') {
                Dml_RecNest.original = r.Id;
                String helper = r.Name + ' helper';
                Dml_RecNest.resave([SELECT Id FROM Sb_Rec__c WHERE Name = :helper].Id, 'poke');
            }
        }
        if (Trigger.isAfter && r.Mode__c == 'nesthelper') Dml_RecNest.resave(Dml_RecNest.original, 'inner');
    }
}
