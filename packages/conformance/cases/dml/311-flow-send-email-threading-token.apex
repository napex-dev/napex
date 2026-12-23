// Sb_Email_Inputs, mode eml_thread: Send Email (action version 3.0.1) with the input addThreadingTokenToBody present and given no value, as Flow Builder saves it
// when the checkbox is left off. Does the insert succeed, and what do the email invocations show?
Integer e0 = Limits.getEmailInvocations();
try {
    insert new Sb_Flow__c(Name = 'eml_thread', Mode__c = 'eml_thread');
    System.debug('eml_thread: inserted, invocations ' + (Limits.getEmailInvocations() - e0));
} catch (Exception e) {
    System.debug('eml_thread: ' + e.getTypeName() + ' ' + e.getMessage());
}
