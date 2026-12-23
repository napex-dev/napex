List<String> out = new List<String>();
Integer e0 = Limits.getEmailInvocations();
insert new Sb_Flow__c(Name = 'one', Mode__c = 'alert', Note__c = 'n1');
out.add('A one row: invocations ' + (Limits.getEmailInvocations() - e0));
Integer e1 = Limits.getEmailInvocations();
List<Sb_Flow__c> many = new List<Sb_Flow__c>();
for (Integer i = 0; i < 3; i++) many.add(new Sb_Flow__c(Name = 'row' + i, Mode__c = 'alert'));
insert many;
out.add('B three rows: invocations ' + (Limits.getEmailInvocations() - e1));
try {
  for (Integer i = 0; i < 12; i++) insert new Sb_Flow__c(Name = 'loop' + i, Mode__c = 'alert');
  out.add('C no limit after 12 more');
} catch (Exception e) {
  out.add('C ' + e.getTypeName() + ' ' + e.getMessage());
}
out.add('D invocations ' + Limits.getEmailInvocations());
for (String s : out) System.debug(s);
