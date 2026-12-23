List<String> out = new List<String>();
// The org numbers each error it reports ("Error ID: 123-45 (-678)"): the case keeps the text without it.
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
// A failed Create Records inside an after-save flow, and an Apex action that throws: neither has a fault path.
for (String mode : new String[]{ 'faultsave', 'faultact' }) {
    try { insert new Sb_Flow__c(Name = 'a', Mode__c = mode); out.add(mode + ' no exception'); }
    catch (DmlException e) {
        out.add(mode + ' ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X'));
        out.add(mode + ' ' + e.getNumDml() + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replaceAll(idPat, 'Error ID: X') + ' ' + e.getDmlId(0) + ' ' + e.getDmlIndex(0));
    }
    catch (Exception e) { out.add(mode + ' other ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X')); }
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
}
// One row of three faults: all or none fails the lot.
try { insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'c1', Mode__c = 'ok'), new Sb_Flow__c(Name = 'c2', Mode__c = 'faultsave'), new Sb_Flow__c(Name = 'c3', Mode__c = 'ok') }; out.add('bulk no exception'); }
catch (DmlException e) {
    out.add('bulk ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X'));
    out.add('bulk ' + e.getNumDml() + ' ' + e.getDmlIndex(0) + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replaceAll(idPat, 'Error ID: X'));
}
catch (Exception e) { out.add('bulk other ' + e.getTypeName() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X')); }
out.add('bulk rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
for (String s : out) System.debug(s);
