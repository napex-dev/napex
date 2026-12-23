List<String> out = new List<String>();
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
// The fault connector of a failed Update Records of $Record in an after-save flow (Sb_Flow_Fault_Caught, mode caughtupd): the update sets Mode__c past its 40 characters.
// The flow's tasks are 'fault' (the message in its Description, which names the record) and 'continued'. The record keeps its mode: the failed update is not saved.
try {
    Sb_Flow__c r = new Sb_Flow__c(Name = 'r', Mode__c = 'caughtupd');
    insert r;
    out.add('saved ' + [SELECT COUNT() FROM Sb_Flow__c] + ' mode ' + [SELECT Mode__c FROM Sb_Flow__c WHERE Id = :r.Id].Mode__c);
} catch (Exception e) { out.add('threw ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X')); }
for (Task t : [SELECT Subject, Description FROM Task WHERE Subject IN ('fault', 'continued') ORDER BY Subject]) out.add('task ' + t.Subject + ' [' + (t.Description == null ? null : t.Description.replaceAll(idPat, 'Error ID: X').replaceAll('records: [a-zA-Z0-9]{15,18}', 'records: ID').trim()) + ']');
delete [SELECT Id FROM Task WHERE Subject IN ('fault', 'continued')];
delete [SELECT Id FROM Sb_Flow__c];
// Three rows, two fault: each takes its own path through the connector.
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'b1', Mode__c = 'caughtupd'), new Sb_Flow__c(Name = 'b2', Mode__c = 'ok'), new Sb_Flow__c(Name = 'b3', Mode__c = 'caughtupd') };
out.add('bulk rows ' + [SELECT COUNT() FROM Sb_Flow__c] + ' fault tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'fault'] + ' continued ' + [SELECT COUNT() FROM Task WHERE Subject = 'continued']);
for (String s : out) System.debug(s);
