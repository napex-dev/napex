// Sb_Email_Inputs (after-save on Sb_Flow__c create, by Mode__c): Send Email (action version 3.0.1) with recipientAddresses, a collection of
// texts, instead of emailAddresses (eml_recip, also composeEmailContent and sendRichBody), and with senderType CurrentUser (eml_current).
// Does the insert succeed, and what do the email invocations show?
List<String> out = new List<String>();
for (String mode : new List<String>{ 'eml_recip', 'eml_current' }) {
    Integer e0 = Limits.getEmailInvocations();
    try {
        insert new Sb_Flow__c(Name = mode, Mode__c = mode);
        out.add(mode + ': inserted, invocations ' + (Limits.getEmailInvocations() - e0));
    } catch (Exception e) {
        out.add(mode + ': ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String s : out) System.debug(s);
