List<String> out = new List<String>();
Account acc = new Account(Name = 'Acme');
Account empty = new Account(Name = 'Empty');
insert new List<Account>{ acc, empty };
Contact con = new Contact(LastName = 'Smith', AccountId = acc.Id);
insert con;
Datetime past = Datetime.now().addDays(-30);
Datetime future = Datetime.now().addDays(30);
insert new List<Task>{
  new Task(Subject = 'open-1', WhatId = acc.Id, Status = 'Not Started', ActivityDate = Date.today().addDays(5), Priority = 'High'),
  new Task(Subject = 'open-2', WhatId = acc.Id, Status = 'In Progress', ActivityDate = Date.today().addDays(1)),
  new Task(Subject = 'open-3', WhatId = acc.Id, Status = 'Not Started'),
  new Task(Subject = 'closed-1', WhatId = acc.Id, Status = 'Completed', ActivityDate = Date.today().addDays(-3)),
  new Task(Subject = 'closed-2', WhatId = acc.Id, Status = 'Completed', ActivityDate = Date.today().addDays(-9)),
  new Task(Subject = 'contact-task', WhoId = con.Id, Status = 'Not Started')
};
insert new List<Event>{
  new Event(Subject = 'future-1', WhatId = acc.Id, StartDateTime = future, DurationInMinutes = 30),
  new Event(Subject = 'future-2', WhatId = acc.Id, StartDateTime = future.addDays(5), DurationInMinutes = 30),
  new Event(Subject = 'past-1', WhatId = acc.Id, StartDateTime = past, DurationInMinutes = 30),
  new Event(Subject = 'past-2', WhatId = acc.Id, StartDateTime = past.addDays(-10), DurationInMinutes = 30)
};
for (Account a : [SELECT Name, (SELECT Subject, IsTask FROM OpenActivities ORDER BY Subject) FROM Account WHERE Id = :acc.Id]) {
  out.add('open count ' + a.OpenActivities.size());
  for (OpenActivity o : a.OpenActivities) out.add('open ' + o.Subject + ' task=' + o.IsTask);
}
for (Account a : [SELECT Name, (SELECT Subject, IsTask FROM ActivityHistories ORDER BY Subject) FROM Account WHERE Id = :acc.Id]) {
  out.add('history count ' + a.ActivityHistories.size());
  for (ActivityHistory h : a.ActivityHistories) out.add('history ' + h.Subject + ' task=' + h.IsTask);
}
for (Account a : [SELECT Name, (SELECT Subject FROM OpenActivities ORDER BY Subject DESC LIMIT 2) FROM Account WHERE Id = :acc.Id]) {
  List<String> n = new List<String>(); for (OpenActivity o : a.OpenActivities) n.add(o.Subject); out.add('open desc limit 2 ' + n);
}
for (Account a : [SELECT Name, (SELECT Subject FROM ActivityHistories ORDER BY ActivityDate DESC LIMIT 1) FROM Account WHERE Id = :acc.Id]) {
  List<String> n = new List<String>(); for (ActivityHistory o : a.ActivityHistories) n.add(o.Subject); out.add('history by date limit 1 ' + n);
}
for (Account a : [SELECT Name, (SELECT Subject FROM OpenActivities WHERE IsTask = true ORDER BY Subject) FROM Account WHERE Id = :acc.Id]) {
  List<String> n = new List<String>(); for (OpenActivity o : a.OpenActivities) n.add(o.Subject); out.add('open tasks only ' + n);
}
for (Account a : [SELECT Name, (SELECT Subject FROM OpenActivities), (SELECT Subject FROM ActivityHistories) FROM Account WHERE Id = :empty.Id]) {
  out.add('empty ' + a.OpenActivities.size() + ' ' + a.ActivityHistories.size());
}
for (Contact c : [SELECT LastName, (SELECT Subject FROM OpenActivities) FROM Contact WHERE Id = :con.Id]) out.add('contact open ' + c.OpenActivities.size());
for (Account a : [SELECT Name, (SELECT Subject FROM OpenActivities LIMIT 3) FROM Account WHERE Id = :acc.Id]) out.add('open limit 3 ' + a.OpenActivities.size());
// closing a task moves it
Task t = [SELECT Id FROM Task WHERE Subject = 'open-1'];
t.Status = 'Completed';
update t;
for (Account a : [SELECT Name, (SELECT Subject FROM OpenActivities), (SELECT Subject FROM ActivityHistories) FROM Account WHERE Id = :acc.Id]) out.add('after close ' + a.OpenActivities.size() + ' ' + a.ActivityHistories.size());
for (String s : out) System.debug(s);
