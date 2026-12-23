Messaging.SingleEmailMessage none = new Messaging.SingleEmailMessage();
none.setSubject('no recipient');
none.setPlainTextBody('x');
none.setSaveAsActivity(false);
try {
    Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ none });
    System.debug('A sent');
} catch (Exception e) { System.debug('A ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('B ' + Limits.getEmailInvocations());
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ none }, false);
    Messaging.SendEmailError err = rs[0].getErrors()[0];
    System.debug('C ' + rs[0].isSuccess() + ' ' + err.getMessage() + ' ' + err.getStatusCode() + ' ' + err.getFields() + ' ' + (err.getTargetObjectId() == null));
} catch (Exception e) { System.debug('C ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('D ' + Limits.getEmailInvocations());
Messaging.SingleEmailMessage bad = new Messaging.SingleEmailMessage();
bad.setToAddresses(new List<String>{ 'not an address' });
bad.setSubject('bad');
bad.setPlainTextBody('x');
bad.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ bad }, false);
    System.debug('E ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('E ' + e.getTypeName() + ' ' + e.getMessage()); }
Messaging.SingleEmailMessage nobody = new Messaging.SingleEmailMessage();
nobody.setToAddresses(new List<String>{ 'a@example.invalid' });
nobody.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ nobody }, false);
    System.debug('F ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('F ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('G ' + Limits.getEmailInvocations());
