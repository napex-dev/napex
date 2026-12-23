// An alias in FROM inside toLabel(), a date function, TYPEOF and next to binds.
Account acc = new Account(Name = 'Sb_alf acc', Type = 'Prospect');
insert acc;
insert new Opportunity(Name = 'Sb_alf opp', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 6, 1), Amount = 7, AccountId = acc.Id);
insert new Task(Subject = 'Sb_alf task', WhatId = acc.Id);
System.debug([SELECT toLabel(a.Type) FROM Account a WHERE a.Name = 'Sb_alf acc' AND toLabel(a.Type) = 'Prospect'].Type);
for (AggregateResult r : [SELECT CALENDAR_YEAR(o.CloseDate) yr, SUM(o.Amount) total FROM Opportunity o WHERE o.Name = 'Sb_alf opp' AND CALENDAR_YEAR(o.CloseDate) = 2031 GROUP BY CALENDAR_YEAR(o.CloseDate) ORDER BY CALENDAR_YEAR(o.CloseDate)]) {
    System.debug(r.get('yr') + ' ' + r.get('total'));
}
for (Task t : [SELECT TYPEOF t.What WHEN Account THEN Name ELSE Id END FROM Task t WHERE t.Subject = 'Sb_alf task']) {
    System.debug(t.What.getSObjectType() + ' ' + t.What.get('Name'));
}
Set<Id> ids = new Set<Id>{ acc.Id };
System.debug([SELECT Id FROM Account a WHERE a.Id IN :ids LIMIT 1].size());
System.debug(Database.query('SELECT a.Id FROM Account a WHERE a.Id IN :ids').size());
System.debug(Database.queryWithBinds('SELECT a.Id FROM Account a WHERE a.Name = :n', new Map<String, Object>{ 'n' => 'Sb_alf acc' }, AccessLevel.USER_MODE).size());
System.debug(Database.countQuery('SELECT COUNT() FROM Account a WHERE a.Name = \'Sb_alf acc\''));
System.debug([SELECT Id, a.Name FROM Account a WHERE a.Name = 'Sb_alf acc' FOR UPDATE].size());
