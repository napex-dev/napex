// The after-insert trigger of Sb_Rec__c updates the row after a savepoint and rolls back: which after-save flows are left
// when nothing saves the row again (undoonly), when a later update does (undoagain), when the flows had already run before
// the savepoint (undokept), or had a save and no rollback (undoplain), and for two rows of one statement? The trigger counts the Tasks as it goes.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'undoonly', 'undoagain', 'undokept', 'undoplain' }) {
    Dml_RecTrace.log.clear();
    Integer d0 = Limits.getDmlStatements();
    insert new Sb_Rec__c(Name = 'Sbu ' + mode, Mode__c = mode, Note__c = 'first');
    out.add('A ' + mode + ' dml ' + (Limits.getDmlStatements() - d0));
    for (String s : Dml_RecTrace.log) out.add('D ' + s);
}
Dml_RecTrace.log.clear();
insert new List<Sb_Rec__c>{
    new Sb_Rec__c(Name = 'Sbu one', Mode__c = 'undoagain', Note__c = 'n1'),
    new Sb_Rec__c(Name = 'Sbu two', Mode__c = 'undoonly', Note__c = 'n2')
};
for (String s : Dml_RecTrace.log) out.add('E ' + s);
for (Sb_Rec__c r : [SELECT Name, Note__c FROM Sb_Rec__c WHERE Name LIKE 'Sbu %' ORDER BY Name]) out.add('B row ' + r.Name + ' ' + r.Note__c);
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:Sbu %' OR Subject LIKE 'c:Sbu %' ORDER BY Subject]) out.add('C ' + t.Subject);
for (String s : out) System.debug(s);
