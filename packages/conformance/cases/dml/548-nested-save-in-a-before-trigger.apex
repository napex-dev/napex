// A before-update trigger of Sb_Rec__c saves the row it is saving, directly (nestself) or through another row's after-update
// trigger (nestvia): is the nested save accepted, and how often does the after-save flow run?
for (String mode : new List<String>{ 'nestself', 'nestvia' }) {
    String name = 'Sbnest ' + mode;
    Sb_Rec__c row = new Sb_Rec__c(Name = name, Mode__c = mode, Note__c = 'first');
    insert row;
    if (mode == 'nestvia') insert new Sb_Rec__c(Name = name + ' helper', Mode__c = 'nesthelper', Note__c = 'first');
    Dml_RecNest.done = false;
    Dml_RecTrace.log.clear();
    row.Note__c = 'outer';
    try {
        update row;
        System.debug('outer saved');
    } catch (DmlException e) {
        System.debug('outer ' + e.getMessage());
    }
    Dml_RecTrace.log.sort();
    for (String s : Dml_RecTrace.log) System.debug(s);
    System.debug('stored ' + [SELECT Note__c FROM Sb_Rec__c WHERE Id = :row.Id].Note__c);
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE :('a:' + name + '%') ORDER BY Subject]) System.debug(t.Subject);
}
