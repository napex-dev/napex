// The after-insert trigger of Sb_Rec__c updates another, earlier row after a savepoint and rolls back: do the after-save
// flows of that row run again on a later update of the same statement (sbusibagain), when they had already run before the
// savepoint (sbusibkept)? sbusibonly saves it no more; sbusibplain sets the savepoint and does not roll back.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'sbusibonly', 'sbusibagain', 'sbusibkept', 'sbusibplain' }) {
    insert new Sb_Rec__c(Name = 'Sbu ' + mode + ' target', Mode__c = 'idle', Note__c = 'first');
    delete [SELECT Id FROM Task WHERE Subject LIKE 'a:Sbu %' OR Subject LIKE 'c:Sbu %'];
    Dml_RecTrace.log.clear();
    insert new Sb_Rec__c(Name = 'Sbu ' + mode, Mode__c = mode, Note__c = 'first');
    out.add('A ' + mode);
    for (String s : Dml_RecTrace.log) if (!s.startsWith('before BEFORE') && !s.startsWith('after AFTER')) out.add('D ' + s);
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:Sbu %' OR Subject LIKE 'c:Sbu %' ORDER BY Subject]) out.add('C ' + t.Subject);
}
for (String s : out) System.debug(s);
