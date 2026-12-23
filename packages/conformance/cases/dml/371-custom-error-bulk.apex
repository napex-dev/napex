// A Custom Error for some rows of a statement: all or none, then partial, for a before-save and an after-save flow.
List<String> out = new List<String>();
for (String prefix : new List<String>{ '', 'a_' }) {
    List<Sb_Stop__c> rows = new List<Sb_Stop__c>();
    for (String mode : new List<String>{ 'plain', prefix + 'rec', 'plain', prefix + 'multi' }) rows.add(new Sb_Stop__c(Name = 'r' + rows.size(), Mode__c = mode, Note__c = 'n'));
    String name = prefix == '' ? 'before' : 'after';
    try { insert rows.deepClone(); out.add(name + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of(name, e)); }
    out.add(Dml_StopTrace.trace(name));
    out.add(name + ' rows ' + [SELECT COUNT() FROM Sb_Stop__c]);
    for (Database.SaveResult r : Database.insert(rows, false)) out.add(Dml_StopTrace.of(name + ' partial', r.isSuccess(), r.getId(), r.getErrors()));
    out.add(Dml_StopTrace.trace(name + ' partial'));
    List<String> stored = new List<String>();
    for (Sb_Stop__c r : [SELECT Name FROM Sb_Stop__c ORDER BY Name]) stored.add(r.Name);
    out.add(name + ' stored ' + stored);
    delete [SELECT Id FROM Sb_Stop__c];
    Dml_StopTrace.log.clear();
}
for (String s : out) System.debug(s);
