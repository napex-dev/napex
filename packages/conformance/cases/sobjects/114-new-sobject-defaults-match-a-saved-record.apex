// newSObject(null, true) on objects whose plan fills a value: does the new record hold what a saved record gets?
List<String> out = new List<String>();
SObject m = Schema.EmailMessage.SObjectType.newSObject(null, true);
out.add('message new ' + m.get('Status'));
SObject t = Schema.EmailTemplate.SObjectType.newSObject(null, true);
out.add('template new ' + t.get('TemplateStyle') + ' ' + t.get('UiType'));
SObject r = Schema.UserRole.SObjectType.newSObject(null, true);
out.add('role new ' + r.get('OpportunityAccessForAccountOwner'));
SObject plain = Schema.EmailMessage.SObjectType.newSObject(null, false);
out.add('message plain ' + plain.get('Status'));
EmailMessage saved = new EmailMessage(Subject = 'x');
insert saved;
out.add('message saved ' + [SELECT Status FROM EmailMessage WHERE Id = :saved.Id].Status);
for (String s : out) System.debug(s);
