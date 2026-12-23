// Two after-save flows on one row, one refusing it with a Custom Error and one faulting: a_late, the Custom Error first (Sb_Stop_After, then Sb_Stop_Nest, whose
// Create Records fails); a_first, the fault first (Sb_Stop_After, then the Custom Error of Sb_Stop_After_Two). All or none, then partial beside a row that is saved.
// The trigger's trace is shown for a_late only: the fault of a_first is a text too long, which case dml/367 covers.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'a_late', 'a_first' }) {
    try { insert new Sb_Stop__c(Name = 'Row', Mode__c = mode, Note__c = 'rec'); out.add(mode + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of(mode, e)); }
    String whole = Dml_StopTrace.trace(mode);
    List<Sb_Stop__c> rows = new List<Sb_Stop__c>{ new Sb_Stop__c(Name = 'Row', Mode__c = mode, Note__c = 'rec'), new Sb_Stop__c(Name = 'Other', Mode__c = 'plain') };
    for (Database.SaveResult r : Database.insert(rows, false)) out.add(Dml_StopTrace.of(mode + ' partial', r.isSuccess(), r.getId(), r.getErrors()));
    String partial = Dml_StopTrace.trace(mode + ' partial');
    if (mode == 'a_late') out.addAll(new List<String>{ whole, partial });
}
for (String s : out) System.debug(s);
