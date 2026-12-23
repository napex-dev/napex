// Two messages by targetObjectId, one to the running user and one to a user that does not exist, with allOrNone true. Nothing is sent.
Messaging.SingleEmailMessage ok = new Messaging.SingleEmailMessage();
ok.setSubject('ok');
ok.setPlainTextBody('ok');
ok.setTargetObjectId(UserInfo.getUserId());
ok.setSaveAsActivity(false);
Messaging.SingleEmailMessage bad = new Messaging.SingleEmailMessage();
bad.setSubject('bad');
bad.setPlainTextBody('bad');
bad.setTargetObjectId('005000000000099AAA');
bad.setSaveAsActivity(false);
try {
    Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ bad, ok }, true);
    System.debug('no exception');
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug('invocations ' + Limits.getEmailInvocations());
try {
    Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ ok, bad }, true);
    System.debug('no exception');
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug('invocations ' + Limits.getEmailInvocations());
