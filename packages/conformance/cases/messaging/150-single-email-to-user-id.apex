// setToAddresses with a User Id instead of an address (dlrs RollupJob mails the user that scheduled the job).
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ UserInfo.getUserId() });
m.setSubject('Sb user id address');
m.setPlainTextBody('body');
try {
    List<Messaging.SendEmailResult> r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m });
    System.debug('success ' + r[0].isSuccess());
    System.debug('errors ' + r[0].getErrors().size());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('invocations ' + Limits.getEmailInvocations());
