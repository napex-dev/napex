// Every error a row has when Custom Errors add up, as a partial save lists them: two elements of one flow (next: two record-level messages; next_rf: record then
// field; next_fr: field then record; next_ff: one field twice; next_rfr: record, field, record), two flows (both, a_both), a trigger that would refuse the row too (trig), and a fault after the element (a_fault).
List<String> out = new List<String>();
for (String mode : new List<String>{ 'next', 'next_rf', 'next_fr', 'next_ff', 'next_rfr', 'both', 'trig', 'a_both', 'a_fault' }) {
    for (Database.SaveResult r : Database.insert(new List<Sb_Stop__c>{ new Sb_Stop__c(Name = 'Row', Mode__c = mode) }, false)) out.add(Dml_StopTrace.of(mode, r.isSuccess(), r.getId(), r.getErrors()));
}
for (String s : out) System.debug(s);
