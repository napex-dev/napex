List<String> out = new List<String>();
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
// Interviews started from Apex: an unhandled failed save, and the fault connector of a failed save and of a throwing action.
for (String mode : new String[]{ 'unhandled', 'save', 'act' }) {
    Flow.Interview.Sb_Fault_Auto f = new Flow.Interview.Sb_Fault_Auto(new Map<String, Object>{ 'vMode' => mode });
    try { f.start(); out.add(mode + ' started'); }
    catch (Exception e) { out.add(mode + ' ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X')); }
    out.add(mode + ' vMsg [' + (f.vMsg == null ? null : f.vMsg.replaceAll(idPat, 'Error ID: X')) + ']');
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
}
for (String s : out) System.debug(s);
