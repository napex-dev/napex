// A before-update trigger of Sb_Rec__c deletes or upserts the row it is saving, or updates a list holding another row of
// Trigger.new and a row outside it: which are refused, and what do the after-save flows do?
for (String mode : new List<String>{ 'helddelete', 'heldupsert', 'heldlist' }) {
    String name = 'Sbheld ' + mode;
    List<Sb_Rec__c> rows = new List<Sb_Rec__c>{ new Sb_Rec__c(Name = name, Mode__c = mode, Note__c = 'first') };
    if (mode == 'heldlist') rows.add(new Sb_Rec__c(Name = name + ' second', Mode__c = 'held', Note__c = 'first'));
    insert rows;
    if (mode == 'heldlist') insert new Sb_Rec__c(Name = name + ' outsider', Mode__c = 'held', Note__c = 'first');
    Dml_RecNest.done = false;
    Dml_RecTrace.log.clear();
    for (Sb_Rec__c r : rows) r.Note__c = 'outer';
    try {
        update rows;
        System.debug('outer saved');
    } catch (DmlException e) {
        System.debug('outer ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0));
    }
    Dml_RecTrace.log.sort();
    for (String s : Dml_RecTrace.log) System.debug(s);
    for (Sb_Rec__c r : [SELECT Name, Note__c FROM Sb_Rec__c WHERE Name LIKE :(name + '%') ORDER BY Name]) System.debug(r.Name + ' ' + r.Note__c);
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE :('a:' + name + '%') ORDER BY Subject]) System.debug(t.Subject);
}
