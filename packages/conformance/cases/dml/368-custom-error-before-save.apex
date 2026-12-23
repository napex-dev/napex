// A Custom Error element in a before-save flow (Sb_Stop_Before, picked by Mode__c): a record-level message with merge fields, a field error, several messages,
// an element after the error (next: two record-level messages; next_rf: record then field; next_fr: field then record), a second flow with an error of its own (both), a trigger that refuses the same row (trig), a formula and a text template (merge).
// The org refuses to deploy an element with two record-level messages.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'rec', 'field', 'multi', 'next', 'next_rf', 'next_fr', 'both', 'trig', 'merge' }) {
    try { insert new Sb_Stop__c(Name = 'Row', Mode__c = mode, Score__c = 1.5); out.add(mode + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of(mode, e)); }
    out.add(Dml_StopTrace.trace(mode));
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Stop__c]);
}
// On update.
Sb_Stop__c row = new Sb_Stop__c(Name = 'Up', Mode__c = 'plain', Note__c = 'old');
insert row;
Dml_StopTrace.log.clear();
for (String mode : new List<String>{ 'rec', 'multi' }) {
    try { update new Sb_Stop__c(Id = row.Id, Mode__c = mode); out.add('update no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of('update ' + mode, e)); }
    out.add(Dml_StopTrace.trace('update ' + mode));
}
out.add('stored ' + [SELECT Mode__c FROM Sb_Stop__c].Mode__c);
for (String s : out) System.debug(s);
