// A before-update trigger of Sb_Roll__c inserts a child that its roll-up counts, so the platform saves the parent inside its
// own before-update trigger: is that refused?
Dml_RollTrace.mute = true;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'Sbheld top');
insert top;
Sb_Roll__c row = new Sb_Roll__c(Name = 'Sbheld roll', Top__c = top.Id);
insert row;
Dml_RecNest.done = false;
Dml_RollTrace.mute = false;
row.Note__c = 'outer';
try {
    update row;
    System.debug('outer saved');
} catch (DmlException e) {
    System.debug('outer ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0));
}
Sb_Roll__c stored = [SELECT Kids__c, Note__c FROM Sb_Roll__c WHERE Id = :row.Id];
System.debug('stored ' + stored.Kids__c + ' ' + stored.Note__c);
