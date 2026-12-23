// An Amount set by hand on an Opportunity that has line items: what is stored, what the update triggers see, what the record in memory keeps,
// an Amount set to null, and a hand-set Amount once the last line item is gone. classes/Dml_AmtTrg prints Trigger.old and Trigger.new.
Id std = [SELECT Id FROM Pricebook2 WHERE IsStandard = true LIMIT 1].Id;
Product2 p = new Product2(Name = 'amt-product', IsActive = true);
insert p;
PricebookEntry pe = new PricebookEntry(Pricebook2Id = std, Product2Id = p.Id, UnitPrice = 100, IsActive = true);
insert pe;
Opportunity o = new Opportunity(Name = 'amt-one', StageName = 'Prospecting', CloseDate = Date.newInstance(2027, 1, 31), Pricebook2Id = std, Amount = 500);
insert o;
System.debug('before lines ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
OpportunityLineItem l = new OpportunityLineItem(OpportunityId = o.Id, PricebookEntryId = pe.Id, Quantity = 3, UnitPrice = 100);
insert l;
System.debug('line inserted ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
o.Amount = 700;
Database.SaveResult r = Database.update(o, false);
System.debug('hand set ' + r.isSuccess() + ', memory ' + o.Amount + ', stored ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
update new Opportunity(Id = o.Id, Amount = null);
System.debug('emptied ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
Opportunity queried = [SELECT Amount FROM Opportunity WHERE Id = :o.Id];
queried.Amount = 800;
queried.Name = 'amt-renamed';
update queried;
System.debug('queried then set ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
delete l;
System.debug('line deleted ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
update new Opportunity(Id = o.Id, Amount = 900);
System.debug('hand set with no line ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
