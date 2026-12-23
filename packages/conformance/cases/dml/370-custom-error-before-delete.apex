// A Custom Error element in a before-delete flow (Sb_Stop_Delete, picked by Mode__c): a record-level message, and one with a field error beside it; then one refused row
// of three, all or none and partial.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'd_rec', 'd_multi' }) {
    Sb_Stop__c row = new Sb_Stop__c(Name = 'Row', Mode__c = mode, Note__c = 'n');
    insert row;
    Dml_StopTrace.log.clear();
    try { delete row; out.add(mode + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of(mode, e)); }
    out.add(Dml_StopTrace.trace(mode));
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Stop__c WHERE Mode__c = :mode]);
}
List<Sb_Stop__c> rows = new List<Sb_Stop__c>{ new Sb_Stop__c(Name = 'one', Mode__c = 'plain'), new Sb_Stop__c(Name = 'two', Mode__c = 'd_rec'), new Sb_Stop__c(Name = 'three', Mode__c = 'plain') };
insert rows;
Dml_StopTrace.log.clear();
try { delete rows; out.add('bulk no exception'); }
catch (DmlException e) { out.addAll(Dml_StopTrace.of('bulk', e)); }
out.add(Dml_StopTrace.trace('bulk'));
for (Database.DeleteResult r : Database.delete(rows, false)) out.add(Dml_StopTrace.of('partial', r.isSuccess(), r.getId(), r.getErrors()));
out.add(Dml_StopTrace.trace('partial'));
List<String> left = new List<String>();
for (Sb_Stop__c r : [SELECT Name FROM Sb_Stop__c ORDER BY Name]) left.add(r.Name);
out.add('left ' + left);
for (String s : out) System.debug(s);
