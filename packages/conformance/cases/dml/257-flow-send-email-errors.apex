// Sb_Email_Inputs: Send Email that fails. senderType OrgWideEmailAddress with a senderAddress that is no org-wide address (eml_owa), and a
// recipientAddresses collection whose one element is blank (eml_blank, Note__c empty). How does each fail the insert?
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
List<String> out = new List<String>();
for (String mode : new List<String>{ 'eml_owa', 'eml_blank' }) {
    try {
        insert new Sb_Flow__c(Name = mode, Mode__c = mode);
        out.add(mode + ': inserted');
    } catch (DmlException e) {
        out.add(mode + ': ' + e.getTypeName() + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replaceAll(idPat, 'Error ID: X'));
    }
    out.add(mode + ' rows ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = :mode]);
}
for (String s : out) System.debug(s);
