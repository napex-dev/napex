// variant: default
// switch: productSchedules=false
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// What an OpportunityLineItem does with product schedules off (the default org): the line item's TotalPrice and the Opportunity's Amount, as products/001 shows them with schedules on.
List<String> out = new List<String>();
Id std = [SELECT Id FROM Pricebook2 WHERE IsStandard = true LIMIT 1].Id;
Product2 p = new Product2(Name = 'prd off', IsActive = true);
insert p;
PricebookEntry pe = new PricebookEntry(Pricebook2Id = std, Product2Id = p.Id, UnitPrice = 100, IsActive = true);
insert pe;
Opportunity o = new Opportunity(Name = 'prd off', StageName = 'Prospecting', CloseDate = Date.newInstance(2027, 1, 31), Pricebook2Id = std);
insert o;
OpportunityLineItem l = new OpportunityLineItem(OpportunityId = o.Id, PricebookEntryId = pe.Id, Quantity = 3, UnitPrice = 100);
Prd_Trace.enabled = true;
insert l;
Prd_Trace.enabled = false;
out.add('1 insert: total ' + [SELECT TotalPrice FROM OpportunityLineItem WHERE Id = :l.Id].TotalPrice + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
l.UnitPrice = 25;
Prd_Trace.enabled = true;
update l;
Prd_Trace.enabled = false;
out.add('2 update: total ' + [SELECT TotalPrice FROM OpportunityLineItem WHERE Id = :l.Id].TotalPrice + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
delete l;
out.add('3 delete: amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o.Id].Amount);
for (String s : out) System.debug(s);
