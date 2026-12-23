// A message addressed by targetObjectId to a user, with subject, html and plain text, no activity and no To address. Sends one email to the running user.
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setSubject('Sandbar target user');
m.setHtmlBody('<p>Sandbar</p>');
m.setPlainTextBody('Sandbar');
m.setTargetObjectId(UserInfo.getUserId());
m.setSaveAsActivity(false);
System.debug('target ' + (m.getTargetObjectId() == UserInfo.getUserId()) + ' recipients ' + m.getToAddresses());
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m });
    System.debug('count ' + rs.size() + ' success ' + rs[0].isSuccess() + ' errors ' + rs[0].getErrors().size());
    System.debug('result ' + rs[0]);
} catch (Exception e) { System.debug('send: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('invocations ' + Limits.getEmailInvocations());
System.debug('after send ' + m.getToAddresses() + ' ' + (m.getTargetObjectId() == UserInfo.getUserId()));
