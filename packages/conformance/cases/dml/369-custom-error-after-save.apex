// A Custom Error element in an after-save flow (Sb_Stop_After, picked by Mode__c): a record-level message, a field error, several messages, a second flow with an
// error of its own (a_both), and an element between two Create Records (a_work): what ran before it is undone, and the trigger shows whether what follows it runs.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'a_rec', 'a_field', 'a_multi', 'a_both', 'a_work' }) {
    try { insert new Sb_Stop__c(Name = 'Row', Mode__c = mode, Score__c = 1.5); out.add(mode + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of(mode, e)); }
    out.add(Dml_StopTrace.trace(mode));
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Stop__c]);
}
// On update.
Sb_Stop__c row = new Sb_Stop__c(Name = 'Up', Mode__c = 'plain', Note__c = 'old');
insert row;
Dml_StopTrace.log.clear();
try { update new Sb_Stop__c(Id = row.Id, Mode__c = 'a_rec'); out.add('update no exception'); }
catch (DmlException e) { out.addAll(Dml_StopTrace.of('update', e)); }
out.add(Dml_StopTrace.trace('update'));
out.add('stored ' + [SELECT Mode__c FROM Sb_Stop__c].Mode__c);
for (String s : out) System.debug(s);
