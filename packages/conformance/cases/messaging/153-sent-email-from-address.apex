// The FromAddress of the EmailMessage a send with a whatId leaves behind: whose address it is, and the name beside it.
Account a = new Account(Name = 'Mail From');
insert a;
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ 'foobar@example.com' });
m.setPlainTextBody('See Spot run.');
m.setSubject('from whom');
m.setWhatId(a.Id);
System.debug('sent ' + Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m })[0].isSuccess());
EmailMessage e = [SELECT FromAddress, FromName, ValidatedFromAddress FROM EmailMessage WHERE RelatedToId = :a.Id];
System.debug('is the user email ' + (e.FromAddress == UserInfo.getUserEmail()));
System.debug('is the user email, any case ' + e.FromAddress.equalsIgnoreCase(UserInfo.getUserEmail()));
System.debug('name is the user name ' + (e.FromName == UserInfo.getName()));
System.debug('validated null ' + (e.ValidatedFromAddress == null));
System.debug('validated is from ' + (e.ValidatedFromAddress == e.FromAddress));
