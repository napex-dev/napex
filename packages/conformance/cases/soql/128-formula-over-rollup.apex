// A formula field that reads roll-ups: empty parent (a blank SUM or a 0?), with children, after a child change, and Formula.recalculateFormulas.
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup128');
insert p;
System.debug('empty ' + [SELECT Shape__c, TotalPlus__c, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id]);
Sb_Child__c c = new Sb_Child__c(Parent__c = p.Id, Amount__c = 2.25);
insert c;
System.debug('one child ' + [SELECT Shape__c, TotalPlus__c, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id]);
c.Amount__c = null;
update c;
System.debug('amount nulled ' + [SELECT Shape__c, TotalPlus__c, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id]);
delete c;
System.debug('child deleted ' + [SELECT Shape__c, TotalPlus__c, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id]);
insert new Sb_Child__c(Parent__c = p.Id, Amount__c = 7);
System.debug('where on the formula ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Id = :p.Id AND TotalPlus__c = 8]);
System.debug('order by the formula ' + [SELECT Shape__c FROM Sb_Parent__c WHERE Id = :p.Id ORDER BY TotalPlus__c DESC]);
// recalculateFormulas on a row that holds the roll-ups, and on one that does not.
Sb_Parent__c held = [SELECT Id, Total__c, Children__c, Shape__c, TotalPlus__c FROM Sb_Parent__c WHERE Id = :p.Id];
List<FormulaRecalcResult> results = Formula.recalculateFormulas(new List<Sb_Parent__c>{ held });
System.debug(results[0].isSuccess() + ' ' + results[0].getErrors());
System.debug('recalculated ' + held.Shape__c + ' ' + held.TotalPlus__c);
Sb_Parent__c fresh = new Sb_Parent__c(Name = 'in memory');
Formula.recalculateFormulas(new List<Sb_Parent__c>{ fresh });
System.debug('in memory, never saved ' + fresh.Shape__c + ' ' + fresh.TotalPlus__c);
Sb_Parent__c stored = new Sb_Parent__c(Id = p.Id);
Formula.recalculateFormulas(new List<Sb_Parent__c>{ stored });
System.debug('Id only ' + stored.Shape__c + ' ' + stored.TotalPlus__c);
delete p;
