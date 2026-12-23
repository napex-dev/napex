// An entry formula reading a hierarchy custom setting: Sb_Entry_Setup starts for Status__c = 'setup' while $Setup.Sb_Hier__c.Guard__c is true
// for the running user (user row, then org default; no row is false) and writes ByFormula__c = 'setup'.
static void run(String step) {
    Sb_Entry__c e = new Sb_Entry__c(Name = 'e', Status__c = 'setup');
    insert e;
    Sb_Entry__c o = new Sb_Entry__c(Name = 'o', Status__c = 'other');
    insert o;
    System.debug(step + ' setup=' + [SELECT ByFormula__c FROM Sb_Entry__c WHERE Id = :e.Id].ByFormula__c + ' other=' + [SELECT ByFormula__c FROM Sb_Entry__c WHERE Id = :o.Id].ByFormula__c);
    delete [SELECT Id FROM Sb_Entry__c];
}
run('A no row');
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Guard__c = false);
run('B org false');
update new Sb_Hier__c(Id = [SELECT Id FROM Sb_Hier__c LIMIT 1].Id, Guard__c = true);
run('C org true');
Sb_Hier__c u = new Sb_Hier__c(SetupOwnerId = UserInfo.getUserId(), Guard__c = false);
insert u;
run('D user false over org true');
update new Sb_Hier__c(Id = u.Id, Guard__c = true);
delete [SELECT Id FROM Sb_Hier__c WHERE SetupOwnerId = :UserInfo.getOrganizationId()];
run('E user true only');
delete [SELECT Id FROM Sb_Hier__c];
