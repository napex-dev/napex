// A merge fires the delete triggers of the losing records and the update triggers of the master, before and after; the order is shown by the trigger's debug lines.
Lead master = new Lead(LastName = 'master', Company = 'Sb_Merge m', Phone = '1');
Lead d1 = new Lead(LastName = 'loser1', Company = 'Sb_Merge d1', Phone = '2');
Lead d2 = new Lead(LastName = 'loser2', Company = 'Sb_Merge d2', Phone = '3');
insert new List<Lead>{ master, d1, d2 };
System.debug('--- merge, master unchanged');
Database.merge(master, new List<Lead>{ d1, d2 });
System.debug('--- merge, a field set on the master');
Lead m2 = new Lead(LastName = 'master2', Company = 'Sb_Merge m2', Phone = '1');
Lead d3 = new Lead(LastName = 'loser3', Company = 'Sb_Merge d3');
insert new List<Lead>{ m2, d3 };
m2.Phone = '9';
merge m2 d3;
System.debug('--- done');
System.debug('master phone ' + [SELECT Phone FROM Lead WHERE Id = :m2.Id].Phone);
System.debug('bin ' + [SELECT COUNT() FROM Lead WHERE Id = :d3.Id ALL ROWS]);
