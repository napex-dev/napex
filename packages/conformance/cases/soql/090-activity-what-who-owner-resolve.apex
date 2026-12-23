List<String> out = new List<String>();
Account acc = new Account(Name = 'Acme');
insert acc;
Opportunity opp = new Opportunity(Name = 'Deal', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = acc.Id);
insert opp;
Contact con = new Contact(LastName = 'Smith', AccountId = acc.Id);
insert con;
Lead led = new Lead(LastName = 'Jones', Company = 'LeadCo');
insert led;
Sb_Parent__c par = new Sb_Parent__c(Name = 'Par', Score__c = 1);
insert par;
insert new List<Task>{
  new Task(Subject = 'T-acc', WhatId = acc.Id),
  new Task(Subject = 'T-opp', WhatId = opp.Id),
  new Task(Subject = 'T-con', WhoId = con.Id),
  new Task(Subject = 'T-lead', WhoId = led.Id),
  new Task(Subject = 'T-custom', WhatId = par.Id),
  new Task(Subject = 'T-both', WhatId = acc.Id, WhoId = con.Id),
  new Task(Subject = 'T-none')
};
for (Task t : [SELECT Subject, What.Name, What.Type, Who.Name, Who.Type, Owner.Name, Owner.Type FROM Task ORDER BY Subject]) {
  out.add(t.Subject + ' what=' + t.What?.Name + '/' + t.What?.Type + ' who=' + t.Who?.Name + '/' + t.Who?.Type + ' owner=' + (t.Owner.Name == UserInfo.getName()) + '/' + t.Owner.Type);
}
for (Task t : [SELECT Subject, What.Name FROM Task WHERE What.Name = 'Acme' ORDER BY Subject]) out.add('where what Acme ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE What.Name = 'Deal']) out.add('where what Deal ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE Who.Name = 'Smith' ORDER BY Subject]) out.add('where who Smith ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE Who.LastName = 'Jones']) out.add('where who lastname Jones ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE What.Type = 'Account' ORDER BY Subject]) out.add('where what type Account ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE Owner.Name = :UserInfo.getName() ORDER BY Subject LIMIT 2]) out.add('where owner ' + t.Subject);
List<String> ord = new List<String>();
for (Task t : [SELECT Subject, What.Name FROM Task WHERE WhatId != null ORDER BY What.Name, Subject]) ord.add(t.Subject + ':' + t.What.Name);
out.add('order asc ' + ord);
ord = new List<String>();
for (Task t : [SELECT Subject, What.Name FROM Task WHERE WhatId != null ORDER BY What.Name DESC, Subject]) ord.add(t.Subject + ':' + t.What.Name);
out.add('order desc ' + ord);
Task ta = [SELECT Id, What.Name FROM Task WHERE Subject = 'T-acc'];
out.add('what instanceof Account ' + (ta.What instanceof Account));
out.add('what type ' + ta.What.getSObjectType());
Task to = [SELECT Id, What.Name FROM Task WHERE Subject = 'T-opp'];
out.add('opp instanceof Opportunity ' + (to.What instanceof Opportunity) + ' ' + (to.What instanceof Account));
Task tc = [SELECT Id, Who.Name FROM Task WHERE Subject = 'T-con'];
out.add('who instanceof Contact ' + (tc.Who instanceof Contact) + ' ' + (tc.Who instanceof Lead));
Task tl = [SELECT Id, Who.Name FROM Task WHERE Subject = 'T-lead'];
out.add('who instanceof Lead ' + (tl.Who instanceof Lead));
Task tn = [SELECT Id, What.Name FROM Task WHERE Subject = 'T-none'];
out.add('none ' + tn.What);
try { Task tx = [SELECT Id, What.Name FROM Task WHERE Subject = 'T-acc']; Account a = (Account) tx.What; out.add('cast ' + a.Name); } catch (Exception e) { out.add('cast ' + e.getTypeName() + ' ' + e.getMessage()); }
try { Task tx = [SELECT Id, What.Name FROM Task WHERE Subject = 'T-acc']; out.add('typeof ' + tx.getSObject('What').get('Name')); } catch (Exception e) { out.add('getSObject ' + e.getTypeName() + ' ' + e.getMessage()); }
try { List<Task> r = [SELECT Id, TYPEOF What WHEN Account THEN Name WHEN Opportunity THEN StageName END FROM Task WHERE WhatId != null ORDER BY Subject]; out.add('typeof query ' + r.size()); } catch (Exception e) { out.add('typeof query ' + e.getTypeName() + ' ' + e.getMessage()); }
// Event
insert new Event(Subject = 'E-acc', WhatId = acc.Id, WhoId = con.Id, StartDateTime = Datetime.newInstanceGmt(2030, 1, 1, 10, 0, 0), DurationInMinutes = 30);
Event ev = [SELECT Subject, What.Name, What.Type, Who.Name, Owner.Name FROM Event];
out.add('event ' + ev.What.Name + '/' + ev.What.Type + ' ' + ev.Who.Name + ' ' + (ev.Owner.Name == UserInfo.getName()));
out.add('event where ' + [SELECT COUNT() FROM Event WHERE What.Name = 'Acme' AND Who.Name = 'Smith']);
for (String s : out) System.debug(s);
