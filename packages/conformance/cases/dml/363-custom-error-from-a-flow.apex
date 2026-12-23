// A Custom Error that stops the save another flow makes: an after-save flow with no fault path (Sb_Stop_Nest creates a row whose Mode__c is the Note__c of its own),
// and an autolaunched one whose fault path returns $Flow.FaultMessage (Sb_Stop_Maker). Not in the case: a record-triggered flow with the element started from Apex (Sb_Stop_Before_Two) ends the run with a numbered System.UnexpectedException.
List<String> out = new List<String>();
for (String mode : new List<String>{ 'rec', 'field', 'multi', 'a_rec', 'a_multi' }) {
    try { insert new Sb_Stop__c(Name = 'Outer', Mode__c = 'nest', Note__c = mode); out.add('nest ' + mode + ' no exception'); }
    catch (DmlException e) { out.addAll(Dml_StopTrace.of('nest ' + mode, e)); }
    out.add('nest ' + mode + ' rows ' + [SELECT COUNT() FROM Sb_Stop__c]);
    Flow.Interview i = Flow.Interview.createInterview('Sb_Stop_Maker', new Map<String, Object>{ 'vMode' => mode });
    try { i.start(); out.add('maker ' + mode + ' ' + i.getVariableValue('vMsg')); }
    catch (Exception e) { out.add('maker ' + mode + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
