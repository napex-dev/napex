List<String> out = new List<String>();
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ 'sandbar-nobody@example.com' });
m.setSubject('apex');
m.setPlainTextBody('apex');
for (Integer i = 0; i < 8; i++) Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m });
out.add('A after 8 apex sends: ' + Limits.getEmailInvocations());
insert new Sb_Flow__c(Name = 'f1', Mode__c = 'sendemail');
insert new Sb_Flow__c(Name = 'f2', Mode__c = 'alert');
out.add('B after a flow send and an alert: ' + Limits.getEmailInvocations());
try {
  insert new Sb_Flow__c(Name = 'f3', Mode__c = 'sendemail');
  out.add('C no limit ' + Limits.getEmailInvocations());
} catch (Exception e) {
  out.add('C ' + e.getTypeName() + ' ' + e.getMessage() + ' count ' + Limits.getEmailInvocations());
}
out.add('D rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
for (String s : out) System.debug(s);
