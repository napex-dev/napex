// Whether the before triggers see a text longer than its field: saved from Apex on an object with a before-save flow (Sb_Stop__c) and on one without any flow before the
// save (Sb_Rec__c), and saved by a flow's Create Records on Sb_Stop__c (Sb_Stop_Maker).
List<String> out = new List<String>();
String tooLong = 'this mode is much longer than the forty characters of the field, and longer than the eighty of the other';
try { insert new Sb_Stop__c(Name = 'apex', Mode__c = tooLong); out.add('apex no exception'); }
catch (DmlException e) { out.addAll(Dml_StopTrace.of('apex', e)); }
out.add(Dml_StopTrace.trace('apex'));
try { insert new Sb_Rec__c(Name = 'apex', Mode__c = tooLong); out.add('no flow no exception'); }
catch (DmlException e) { out.addAll(Dml_StopTrace.of('no flow', e)); }
out.add('no flow trace ' + String.join(Dml_RecTrace.log, '; '));
Flow.Interview i = Flow.Interview.createInterview('Sb_Stop_Maker', new Map<String, Object>{ 'vMode' => tooLong });
i.start();
out.add('flow ' + i.getVariableValue('vMsg'));
out.add(Dml_StopTrace.trace('flow'));
for (String s : out) System.debug(s);
