List<String> out = new List<String>();
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
// The fault connector of a failed Create Records and of a throwing Apex action: the flow goes on, and $Flow.FaultMessage holds the org's text.
// The flow's tasks are 'fault' (the message in its Description, which a text area stores without its trailing blank: case dml/183 shows the raw text) and 'continued'.
for (String mode : new String[]{ 'caughtsave', 'caughtact' }) {
    try {
        insert new Sb_Flow__c(Name = 'r', Mode__c = mode);
        out.add(mode + ' saved ' + [SELECT COUNT() FROM Sb_Flow__c]);
    } catch (Exception e) { out.add(mode + ' threw ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X')); }
    for (Task t : [SELECT Subject, Description FROM Task WHERE Subject IN ('fault', 'continued') ORDER BY Subject]) out.add(mode + ' task ' + t.Subject + ' [' + (t.Description == null ? null : t.Description.replaceAll(idPat, 'Error ID: X').trim()) + ']');
    delete [SELECT Id FROM Task WHERE Subject IN ('fault', 'continued')];
    delete [SELECT Id FROM Sb_Flow__c];
}
// Three rows, two fault: each takes its own path through the connector.
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'b1', Mode__c = 'caughtsave'), new Sb_Flow__c(Name = 'b2', Mode__c = 'ok'), new Sb_Flow__c(Name = 'b3', Mode__c = 'caughtsave') };
out.add('bulk rows ' + [SELECT COUNT() FROM Sb_Flow__c] + ' fault tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'fault'] + ' continued ' + [SELECT COUNT() FROM Task WHERE Subject = 'continued']);
for (String s : out) System.debug(s);
