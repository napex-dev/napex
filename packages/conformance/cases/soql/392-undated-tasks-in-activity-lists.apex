// Where an undated Task stands in OpenActivities and ActivityHistories, beside activities dated yesterday, today (UTC) and tomorrow.
DateTime now = DateTime.now();
Date today = Date.newInstance(now.yearGmt(), now.monthGmt(), now.dayGmt());
Account a = new Account(Name = 'Sb_und');
insert a;
List<Task> tasks = new List<Task>();
for (String status : new List<String>{ 'Not Started', 'Completed' }) {
    String p = status == 'Completed' ? 'closed ' : 'open ';
    tasks.add(new Task(Subject = p + 'undated 1', WhatId = a.Id, Status = status));
    tasks.add(new Task(Subject = p + 'tomorrow', WhatId = a.Id, Status = status, ActivityDate = today.addDays(1)));
    tasks.add(new Task(Subject = p + 'today', WhatId = a.Id, Status = status, ActivityDate = today));
    tasks.add(new Task(Subject = p + 'yesterday', WhatId = a.Id, Status = status, ActivityDate = today.addDays(-1)));
    tasks.add(new Task(Subject = p + 'undated 2', WhatId = a.Id, Status = status));
}
insert tasks;
Account got = [SELECT (SELECT Subject FROM OpenActivities), (SELECT Subject FROM ActivityHistories) FROM Account WHERE Id = :a.Id];
for (OpenActivity o : got.OpenActivities) System.debug(o.Subject);
for (ActivityHistory h : got.ActivityHistories) System.debug(h.Subject);
