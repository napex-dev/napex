// ExpectedRevenue and the fiscal fields of an Opportunity after a save.
Opportunity[] rows = new List<Opportunity>{
    new Opportunity(Name = 'Sb_Rev a', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 1, 31), Amount = 1000.5),
    new Opportunity(Name = 'Sb_Rev b', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 5, 1)),
    new Opportunity(Name = 'Sb_Rev c', StageName = 'Closed Won', CloseDate = Date.newInstance(2026, 12, 31), Amount = 12.34),
    new Opportunity(Name = 'Sb_Rev d', StageName = 'Prospecting', CloseDate = Date.newInstance(2027, 8, 15), Amount = 333.33, Probability = 33)
};
insert rows;
System.debug('memory ' + rows[0].ExpectedRevenue + ' ' + rows[0].FiscalYear);
String query = 'SELECT Name, Amount, Probability, ExpectedRevenue, FiscalYear, FiscalQuarter, Fiscal FROM Opportunity WHERE Name LIKE \'Sb_Rev%\' ORDER BY Name';
for (Opportunity o : Database.query(query)) {
    System.debug(o.Name + ' ' + o.ExpectedRevenue + ' ' + o.FiscalYear + ' ' + o.FiscalQuarter + ' ' + o.Fiscal);
}
rows[0].Amount = 70.07;
rows[0].CloseDate = Date.newInstance(2028, 10, 1);
rows[1].Amount = 5;
rows[1].Probability = 0;
rows[2].Amount = null;
update rows;
for (Opportunity o : Database.query(query)) {
    System.debug(o.Name + ' ' + o.ExpectedRevenue + ' ' + o.FiscalYear + ' ' + o.FiscalQuarter + ' ' + o.Fiscal);
}
Schema.DescribeFieldResult d = Opportunity.ExpectedRevenue.getDescribe();
System.debug(d.getScale() + ' ' + d.isCreateable() + ' ' + d.isUpdateable());
