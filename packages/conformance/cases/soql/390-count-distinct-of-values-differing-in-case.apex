// COUNT_DISTINCT of values that differ only in case.
insert new List<Account>{
    new Account(Name = 'Sb_cd abc', Site = 'x'),
    new Account(Name = 'Sb_cd ABC', Site = 'X'),
    new Account(Name = 'Sb_cd Abc', Site = 'y')
};
AggregateResult a = [SELECT COUNT_DISTINCT(Name) n, COUNT_DISTINCT(Site) s, COUNT(Name) c FROM Account WHERE Name LIKE 'Sb_cd%'];
System.debug(a.get('n') + ' ' + a.get('s') + ' ' + a.get('c'));
