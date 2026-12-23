Account acc = new Account(Name = 'Acme', Phone = '123');
insert acc;
Opportunity opp = new Opportunity(Name = 'Deal', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = acc.Id);
insert opp;
Sb_Parent__c par = new Sb_Parent__c(Name = 'Fallback', Score__c = 1);
insert par;
List<Task> tasks = new List<Task>{
  new Task(Subject = 'A', WhatId = acc.Id),
  new Task(Subject = 'B', WhatId = opp.Id),
  new Task(Subject = 'C', WhatId = par.Id),
  new Task(Subject = 'D')
};
insert tasks;
for (Task t : [SELECT Subject, TYPEOF What
    WHEN Account THEN Name, Phone
    WHEN Opportunity THEN Name, Account.Name
    ELSE Name END
    FROM Task WHERE Id IN :tasks ORDER BY Subject]) {
  System.debug(t.Subject + ':' + t.What?.Name);
  if (t.What instanceof Account) System.debug(((Account)t.What).Phone);
  if (t.What instanceof Opportunity) System.debug(((Opportunity)t.What).Account.Name);
}
