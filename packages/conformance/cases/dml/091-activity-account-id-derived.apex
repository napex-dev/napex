List<String> out = new List<String>();
Account acc = new Account(Name = 'Acme');
Account other = new Account(Name = 'Other');
insert new List<Account>{ acc, other };
Opportunity opp = new Opportunity(Name = 'Deal', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = acc.Id);
insert opp;
Contact con = new Contact(LastName = 'Smith', AccountId = other.Id);
insert con;
Contact lone = new Contact(LastName = 'Lone');
insert lone;
Sb_Parent__c par = new Sb_Parent__c(Score__c = 1);
insert par;
Datetime start = Datetime.newInstanceGmt(2030, 6, 1, 9, 0, 0);
List<Task> tasks = new List<Task>{
  new Task(Subject = 'T-acc', WhatId = acc.Id),
  new Task(Subject = 'T-opp', WhatId = opp.Id),
  new Task(Subject = 'T-custom', WhatId = par.Id),
  new Task(Subject = 'T-who', WhoId = con.Id),
  new Task(Subject = 'T-who-lone', WhoId = lone.Id),
  new Task(Subject = 'T-what-who', WhatId = acc.Id, WhoId = con.Id),
  new Task(Subject = 'T-opp-who', WhatId = opp.Id, WhoId = con.Id),
  new Task(Subject = 'T-none')
};
insert tasks;
List<Event> events = new List<Event>{
  new Event(Subject = 'E-acc', WhatId = acc.Id, StartDateTime = start, DurationInMinutes = 30),
  new Event(Subject = 'E-opp', WhatId = opp.Id, StartDateTime = start, DurationInMinutes = 30),
  new Event(Subject = 'E-custom', WhatId = par.Id, StartDateTime = start, DurationInMinutes = 30),
  new Event(Subject = 'E-who', WhoId = con.Id, StartDateTime = start, DurationInMinutes = 30),
  new Event(Subject = 'E-what-who', WhatId = acc.Id, WhoId = con.Id, StartDateTime = start, DurationInMinutes = 30)
};
insert events;
Map<Id, String> names = new Map<Id, String>{ acc.Id => 'Acme', other.Id => 'Other' };
for (Task t : [SELECT Subject, AccountId FROM Task ORDER BY Subject]) out.add('task ' + t.Subject + ' ' + (t.AccountId == null ? null : names.get(t.AccountId)));
for (Event e : [SELECT Subject, AccountId FROM Event ORDER BY Subject]) out.add('event ' + e.Subject + ' ' + (e.AccountId == null ? null : names.get(e.AccountId)));
out.add('in memory ' + tasks[0].AccountId);
for (Task t : [SELECT Subject FROM Task WHERE Account.Name = 'Acme' ORDER BY Subject]) out.add('where Acme ' + t.Subject);
for (Task t : [SELECT Subject FROM Task WHERE Account.Name = 'Other' ORDER BY Subject]) out.add('where Other ' + t.Subject);
for (Task t : [SELECT Subject, Account.Name FROM Task WHERE AccountId = null ORDER BY Subject]) out.add('null account ' + t.Subject);
for (Event e : [SELECT Subject FROM Event WHERE Account.Name = 'Acme' ORDER BY Subject]) out.add('event where Acme ' + e.Subject);
// updates
Task up = [SELECT Id, WhatId FROM Task WHERE Subject = 'T-acc'];
up.WhatId = opp.Id;
update up;
out.add('update to opp ' + (([SELECT AccountId FROM Task WHERE Id = :up.Id].AccountId) == acc.Id));
up.WhatId = par.Id;
update up;
out.add('update to custom ' + [SELECT AccountId FROM Task WHERE Id = :up.Id].AccountId);
up.WhatId = other.Id;
update up;
out.add('update to other ' + (([SELECT AccountId FROM Task WHERE Id = :up.Id].AccountId) == other.Id));
up.WhatId = null;
update up;
out.add('update to null ' + [SELECT AccountId FROM Task WHERE Id = :up.Id].AccountId);
Event ue = [SELECT Id FROM Event WHERE Subject = 'E-acc'];
ue.WhatId = par.Id;
update ue;
out.add('event update to custom ' + [SELECT AccountId FROM Event WHERE Id = :ue.Id].AccountId);
ue.WhatId = other.Id;
update ue;
out.add('event update to other ' + (([SELECT AccountId FROM Event WHERE Id = :ue.Id].AccountId) == other.Id));
for (String s : out) System.debug(s);
