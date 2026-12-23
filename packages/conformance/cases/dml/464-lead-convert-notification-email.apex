// Database.LeadConvert's notification email setting: its default, its setter, and a conversion with it turned off.
Database.LeadConvert lc = new Database.LeadConvert();
System.debug('default ' + lc.isSendNotificationEmail() + ' ' + lc.isDoNotCreateOpportunity());
lc.setSendNotificationEmail(true);
System.debug('set true ' + lc.isSendNotificationEmail());
lc.setSendNotificationEmail(false);
System.debug('set false ' + lc.isSendNotificationEmail());
try {
    Boolean unknown;
    lc.setSendNotificationEmail(unknown);
    System.debug('set null ' + lc.isSendNotificationEmail());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Lead l = new Lead(LastName = 'Sb Notify', Company = 'Sb Notify Co');
insert l;
lc = new Database.LeadConvert();
lc.setLeadId(l.Id);
lc.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
lc.setSendNotificationEmail(false);
lc.setDoNotCreateOpportunity(true);
System.debug('success ' + Database.convertLead(lc).isSuccess());
System.debug('email invocations ' + Limits.getEmailInvocations());
