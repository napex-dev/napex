Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
List<String> many = new List<String>();
for (Integer i = 0; i < 101; i++) many.add('a' + i + '@example.invalid');
m.setToAddresses(many);
m.setSubject('many');
m.setPlainTextBody('x');
m.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m }, false);
    System.debug('A ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('A ' + e.getTypeName() + ' ' + e.getMessage()); }
List<Messaging.SingleEmailMessage> lots = new List<Messaging.SingleEmailMessage>();
Messaging.SingleEmailMessage one = new Messaging.SingleEmailMessage();
one.setToAddresses(new List<String>{ 'a@example.invalid' });
one.setSubject('lots');
one.setPlainTextBody('x');
one.setSaveAsActivity(false);
for (Integer i = 0; i < 11; i++) lots.add(one);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(lots, false);
    System.debug('B ' + rs.size());
} catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('C ' + Limits.getEmailInvocations());
List<Messaging.SingleEmailMessage> withNull = new List<Messaging.SingleEmailMessage>{ null };
try { Messaging.sendEmail(withNull); System.debug('D sent'); } catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
Integer before = Limits.getEmailInvocations();
for (Integer i = 0; i < 11; i++) {
    try { Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ one }, false); } catch (Exception e) { System.debug('E ' + i + ' ' + e.getTypeName() + ' ' + e.getMessage()); break; }
}
System.debug('F ' + Limits.getEmailInvocations());
