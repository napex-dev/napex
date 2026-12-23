// variant: default
// EmailMessage has a Name field that is its describe's name field, and a query reads the Subject in it. Subject itself is not the name field. Nebula Logger takes the record name from it.
Case c = new Case(Subject = 'Parent');
insert c;
EmailMessage m = new EmailMessage(Subject = 'Some subject', ParentId = c.Id);
insert m;
EmailMessage q = [SELECT Id, Name, Subject FROM EmailMessage WHERE Id = :m.Id];
System.debug('name ' + q.Name);
System.debug('subject ' + q.Subject);
System.debug('name is name field ' + Schema.EmailMessage.Name.getDescribe().isNameField());
System.debug('subject is name field ' + Schema.EmailMessage.Subject.getDescribe().isNameField());
System.debug('in field map ' + Schema.EmailMessage.SObjectType.getDescribe().fields.getMap().containsKey('name'));
System.debug('name by get ' + m.get('Name'));
EmailMessage blank = new EmailMessage(ParentId = c.Id, TextBody = 'No subject');
insert blank;
System.debug('blank name ' + [SELECT Name FROM EmailMessage WHERE Id = :blank.Id].Name);
