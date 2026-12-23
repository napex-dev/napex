// A delete trigger (Dml_NestTrg) that deletes a record already being deleted: itself, or the partner whose own trigger deletes the first record.
for (String mode : new List<String>{ 'selfB', 'selfA', 'pairB', 'pairA', 'pairAboth', 'updA' }) {
    Dml_NestLog.log.clear();
    Sb_Nest__c a = new Sb_Nest__c(Name = 'nd', Code__c = mode == 'pairAboth' ? 'pairA' : mode, Count__c = 1);
    Sb_Nest__c b = new Sb_Nest__c(Name = 'nd', Code__c = a.Code__c, Count__c = 2);
    insert new List<Sb_Nest__c>{ a, b };
    a.Note__c = b.Id;
    b.Note__c = a.Id;
    update new List<Sb_Nest__c>{ a, b };
    try {
        delete mode == 'pairAboth' ? new List<Sb_Nest__c>{ a, b } : new List<Sb_Nest__c>{ a };
        System.debug(mode + ' outer delete ok');
    } catch (Exception e) {
        System.debug(mode + ' ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
    }
    for (String line : Dml_NestLog.log) System.debug(mode + ' | ' + line.replaceAll('id = [a-zA-Z0-9]{15}', 'id = <id>'));
    for (Sb_Nest__c r : [SELECT Count__c, IsDeleted FROM Sb_Nest__c WHERE Id IN (:a.Id, :b.Id) ORDER BY Count__c ALL ROWS]) {
        System.debug(mode + ' row ' + r.Count__c + ' deleted ' + r.IsDeleted);
    }
}
