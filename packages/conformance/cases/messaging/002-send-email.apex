System.debug('A ' + Limits.getEmailInvocations() + ' ' + Limits.getLimitEmailInvocations());
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ 'a@example.invalid' });
m.setSubject('Sandbar probe');
m.setPlainTextBody('plain');
m.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m });
    System.debug('B ' + rs.size() + ' ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('C ' + Limits.getEmailInvocations());
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m, m }, false);
    System.debug('D ' + rs.size() + ' ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess());
} catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('E ' + Limits.getEmailInvocations());
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>());
    System.debug('F ' + rs.size());
} catch (Exception e) { System.debug('F ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('G ' + Limits.getEmailInvocations());
try {
    Messaging.sendEmail(null);
    System.debug('H sent');
} catch (Exception e) { System.debug('H ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('I ' + Limits.getEmailInvocations());
