// variant: default
// switch: productSchedules
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for what an OpportunityLineItem insert makes: its default OpportunityLineItemSchedules (1-5) and the change to Opportunity.Amount (6-9).
// Copied from order/003-plan-probe-template. Triggers: classes/Prd_OppTrg, Prd_OliTrg, Prd_OlisTrg print while Prd_Trace.enabled. The Opportunity validation rule
// Prd_Amount_Cap fails on an Amount over 1000 when the name starts with "cap". Product schedules are switched on (the product's defaults need them).
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Id std = [SELECT Id FROM Pricebook2 WHERE IsStandard = true LIMIT 1].Id;
Date close = Date.newInstance(2027, 1, 31);
// Products: both schedules divided, both repeated, quantity only, an uneven divide, none.
Product2 divide = new Product2(Name = 'prd divide', IsActive = true, CanUseQuantitySchedule = true, CanUseRevenueSchedule = true,
    NumberOfQuantityInstallments = 3, QuantityScheduleType = 'Divide', QuantityInstallmentPeriod = 'Monthly',
    NumberOfRevenueInstallments = 3, RevenueScheduleType = 'Divide', RevenueInstallmentPeriod = 'Monthly');
Product2 repeat = new Product2(Name = 'prd repeat', IsActive = true, CanUseQuantitySchedule = true, CanUseRevenueSchedule = true,
    NumberOfQuantityInstallments = 2, QuantityScheduleType = 'Repeat', QuantityInstallmentPeriod = 'Monthly',
    NumberOfRevenueInstallments = 2, RevenueScheduleType = 'Divide', RevenueInstallmentPeriod = 'Monthly');
Product2 repeatRev = new Product2(Name = 'prd repeat revenue', IsActive = true, CanUseQuantitySchedule = true, CanUseRevenueSchedule = true,
    NumberOfQuantityInstallments = 2, QuantityScheduleType = 'Divide', QuantityInstallmentPeriod = 'Monthly',
    NumberOfRevenueInstallments = 2, RevenueScheduleType = 'Repeat', RevenueInstallmentPeriod = 'Monthly');
Product2 qtyOnly = new Product2(Name = 'prd qty', IsActive = true, CanUseQuantitySchedule = true,
    NumberOfQuantityInstallments = 2, QuantityScheduleType = 'Divide', QuantityInstallmentPeriod = 'Monthly');
Product2 revOnly = new Product2(Name = 'prd rev', IsActive = true, CanUseRevenueSchedule = true,
    NumberOfRevenueInstallments = 2, RevenueScheduleType = 'Divide', RevenueInstallmentPeriod = 'Monthly');
Product2 plain = new Product2(Name = 'prd plain', IsActive = true);
insert new List<Product2>{ divide, repeat, qtyOnly, plain, repeatRev, revOnly };
List<PricebookEntry> entries = new List<PricebookEntry>();
for (Product2 p : new List<Product2>{ divide, repeat, qtyOnly, plain, repeatRev, revOnly }) entries.add(new PricebookEntry(Pricebook2Id = std, Product2Id = p.Id, UnitPrice = 100, IsActive = true));
insert entries;
Opportunity o1 = new Opportunity(Name = 'prd one', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o1;
out.add('0 opportunity amount before: ' + [SELECT Amount FROM Opportunity WHERE Id = :o1.Id].Amount);

// 1 divide: quantity 3 at 100 over 3 monthly installments, quantity before revenue.
Prd_Trace.enabled = true;
Integer s0 = Limits.getDmlStatements();
OpportunityLineItem l1 = new OpportunityLineItem(OpportunityId = o1.Id, PricebookEntryId = entries[0].Id, Quantity = 3, UnitPrice = 100);
insert l1;
Prd_Trace.enabled = false;
out.add('1 divide: statements=' + (Limits.getDmlStatements() - s0) + ' schedules ' + Prd_Schedules.of(l1.Id));
out.add('1 total ' + [SELECT TotalPrice FROM OpportunityLineItem WHERE Id = :l1.Id].TotalPrice + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o1.Id].Amount);
OpportunityLineItemSchedule one = [SELECT CreatedById, CreatedDate, LastModifiedById, LastModifiedDate, SystemModstamp FROM OpportunityLineItemSchedule WHERE OpportunityLineItemId = :l1.Id LIMIT 1];
out.add('1 audit: created by me ' + (one.CreatedById == me) + ', modified by me ' + (one.LastModifiedById == me) + ', created=modified ' + (one.CreatedDate == one.LastModifiedDate));

// 2 repeat: the same quantity (a quantity repeat) or revenue (a revenue repeat) in each installment; a product cannot repeat both.
Opportunity o2 = new Opportunity(Name = 'prd two', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o2;
OpportunityLineItem l2 = new OpportunityLineItem(OpportunityId = o2.Id, PricebookEntryId = entries[1].Id, Quantity = 3, UnitPrice = 100);
Prd_Trace.enabled = true;
insert l2;
Prd_Trace.enabled = false;
out.add('2 repeat: schedules ' + Prd_Schedules.of(l2.Id));
out.add('2 total ' + [SELECT TotalPrice FROM OpportunityLineItem WHERE Id = :l2.Id].TotalPrice + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o2.Id].Amount);
OpportunityLineItem l2b = new OpportunityLineItem(OpportunityId = o2.Id, PricebookEntryId = entries[4].Id, Quantity = 3, UnitPrice = 100);
Prd_Trace.enabled = true;
insert l2b;
Prd_Trace.enabled = false;
out.add('2 repeat revenue: schedules ' + Prd_Schedules.of(l2b.Id));
out.add('2 total ' + [SELECT TotalPrice FROM OpportunityLineItem WHERE Id = :l2b.Id].TotalPrice + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o2.Id].Amount);

// 3 quantity only, and an uneven divide.
Opportunity o3 = new Opportunity(Name = 'prd three', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o3;
OpportunityLineItem l3 = new OpportunityLineItem(OpportunityId = o3.Id, PricebookEntryId = entries[2].Id, Quantity = 5, UnitPrice = 100);
insert l3;
out.add('3 quantity only: schedules ' + Prd_Schedules.of(l3.Id));
OpportunityLineItem l3b = new OpportunityLineItem(OpportunityId = o3.Id, PricebookEntryId = entries[0].Id, Quantity = 10, UnitPrice = 10);
insert l3b;
out.add('3 uneven: schedules ' + Prd_Schedules.of(l3b.Id));
OpportunityLineItem l3c = new OpportunityLineItem(OpportunityId = o3.Id, PricebookEntryId = entries[5].Id, Quantity = 1, UnitPrice = 50);
insert l3c;
out.add('3 revenue only: schedules ' + Prd_Schedules.of(l3c.Id));
out.add('3 amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o3.Id].Amount);

// 4 no schedule on the product, and a start date on the line item.
Opportunity o4 = new Opportunity(Name = 'prd four', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o4;
OpportunityLineItem l4 = new OpportunityLineItem(OpportunityId = o4.Id, PricebookEntryId = entries[3].Id, Quantity = 2, UnitPrice = 50);
insert l4;
out.add('4 plain product: schedules ' + Prd_Schedules.of(l4.Id) + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o4.Id].Amount);
OpportunityLineItem l4b = new OpportunityLineItem(OpportunityId = o4.Id, PricebookEntryId = entries[2].Id, Quantity = 2, UnitPrice = 10, ServiceDate = Date.newInstance(2027, 3, 10));
insert l4b;
out.add('4 service date: schedules ' + Prd_Schedules.of(l4b.Id));

// 5 two lines of one opportunity in one insert: the Opportunity's triggers run how many times.
Opportunity o5 = new Opportunity(Name = 'prd five', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o5;
Prd_Trace.enabled = true;
insert new List<OpportunityLineItem>{
    new OpportunityLineItem(OpportunityId = o5.Id, PricebookEntryId = entries[3].Id, Quantity = 1, UnitPrice = 10),
    new OpportunityLineItem(OpportunityId = o5.Id, PricebookEntryId = entries[3].Id, Quantity = 1, UnitPrice = 20)
};
Prd_Trace.enabled = false;
out.add('5 two lines: amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o5.Id].Amount);

// 6 the Opportunity's validation rule refuses the line item's change to Amount: the line item and its schedules are not saved.
Opportunity o6 = new Opportunity(Name = 'cap six', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o6;
Integer lines = [SELECT COUNT() FROM OpportunityLineItem];
Integer sched = [SELECT COUNT() FROM OpportunityLineItemSchedule];
Prd_Trace.enabled = true;
Database.SaveResult r6 = Database.insert(new OpportunityLineItem(OpportunityId = o6.Id, PricebookEntryId = entries[0].Id, Quantity = 30, UnitPrice = 100), false);
Prd_Trace.enabled = false;
out.add('6 cap: success=' + r6.isSuccess() + ' ' + (r6.isSuccess() ? '' : r6.getErrors()[0].getStatusCode() + ' | ' + r6.getErrors()[0].getMessage() + ' | ' + r6.getErrors()[0].getFields()));
out.add('6 lines ' + ([SELECT COUNT() FROM OpportunityLineItem] - lines) + ', schedules ' + ([SELECT COUNT() FROM OpportunityLineItemSchedule] - sched) + ', amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o6.Id].Amount);

// 7 update and delete of a line item move Amount too.
Opportunity o7 = new Opportunity(Name = 'prd seven', StageName = 'Prospecting', CloseDate = close, Pricebook2Id = std);
insert o7;
OpportunityLineItem l7 = new OpportunityLineItem(OpportunityId = o7.Id, PricebookEntryId = entries[3].Id, Quantity = 1, UnitPrice = 10);
insert l7;
Prd_Trace.enabled = true;
l7.UnitPrice = 25;
update l7;
Prd_Trace.enabled = false;
out.add('7 update: amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o7.Id].Amount);
Prd_Trace.enabled = true;
delete l7;
Prd_Trace.enabled = false;
out.add('7 delete: amount ' + [SELECT Amount FROM Opportunity WHERE Id = :o7.Id].Amount);
for (String s : out) System.debug(s);
