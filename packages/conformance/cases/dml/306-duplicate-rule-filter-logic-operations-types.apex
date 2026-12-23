// Duplicate rule filters beyond equals and notEqual. Contact.Sb_FiltLogic_Contact: booleanFilter (1 AND 2) OR 3 over Department equals sbf-a,
// LeadSource equals Web, Department equals sbf-b (matches AssistantName). Contact.Sb_FiltText_Contact: Department startsWith sbf-s, contains x,
// notContain z (matches Fax). Contact.Sb_FiltNum_Contact: Birthdate greaterThan 01/01/2000 (matches HomePhone).
// Lead.Sb_FiltNum_Lead: NumberOfEmployees >= 10 and < 20, AnnualRevenue > 1000 and <= 5000 (matches Website).
List<String> out = new List<String>();
Integer n = 0;

// booleanFilter
insert new Contact(LastName = 'l0', AssistantName = 'A1');
Database.SaveResult r;
r = Database.insert(new Contact(LastName = 'l1', AssistantName = 'A1', Department = 'sbf-a', LeadSource = 'Web'), false);
out.add('1 (1 AND 2) met ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
r = Database.insert(new Contact(LastName = 'l2', AssistantName = 'A1', Department = 'sbf-a'), false);
out.add('2 only 1 met ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 'l3', AssistantName = 'A1', Department = 'sbf-b'), false);
out.add('3 only 3 met ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));
r = Database.insert(new Contact(LastName = 'l4', AssistantName = 'A1', LeadSource = 'Web'), false);
out.add('4 only 2 met ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 'l5', AssistantName = 'A1', Department = 'SBF-B'), false);
out.add('5 3 met in another case ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));

// startsWith, contains, notContain
insert new Contact(LastName = 't0', Fax = 'F1');
r = Database.insert(new Contact(LastName = 't1', Fax = 'F1', Department = 'sbf-sx'), false);
out.add('6 all three met ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
r = Database.insert(new Contact(LastName = 't2', Fax = 'F1', Department = 'SBF-SX'), false);
out.add('7 all three met in another case ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));
r = Database.insert(new Contact(LastName = 't3', Fax = 'F1', Department = 'xsbf-s'), false);
out.add('8 startsWith not met ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 't4', Fax = 'F1', Department = 'sbf-s'), false);
out.add('9 contains not met ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 't5', Fax = 'F1', Department = 'sbf-sxz'), false);
out.add('10 notContain not met ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 't6', Fax = 'F1'), false);
out.add('11 blank text ' + r.isSuccess());

// A date
insert new Contact(LastName = 'd0', HomePhone = 'H1');
r = Database.insert(new Contact(LastName = 'd1', HomePhone = 'H1', Birthdate = Date.newInstance(2001, 5, 5)), false);
out.add('12 date after the bound ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
r = Database.insert(new Contact(LastName = 'd3', HomePhone = 'H1', Birthdate = Date.newInstance(2000, 1, 1)), false);
out.add('14 date equal to the bound ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 'd4', HomePhone = 'H1', Birthdate = Date.newInstance(1999, 1, 1)), false);
out.add('15 date before the bound ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 'd5', HomePhone = 'H1'), false);
out.add('16 date blank ' + r.isSuccess());
r = Database.insert(new Contact(LastName = 'd6', HomePhone = 'H1', Birthdate = Date.newInstance(2000, 1, 2)), false);
out.add('17 date one day after the bound ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));

// Numbers and currency
insert new Lead(LastName = 'n0', Company = 'C', Website = 'w1');
r = Database.insert(new Lead(LastName = 'n1', Company = 'C', Website = 'w1', NumberOfEmployees = 10, AnnualRevenue = 2000), false);
out.add('18 numbers met, lower bound inclusive ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
r = Database.insert(new Lead(LastName = 'n2', Company = 'C', Website = 'w1', NumberOfEmployees = 20, AnnualRevenue = 2000), false);
out.add('19 lessThan 20 fails at 20 ' + r.isSuccess());
r = Database.insert(new Lead(LastName = 'n3', Company = 'C', Website = 'w1', NumberOfEmployees = 19, AnnualRevenue = 5000), false);
out.add('20 lessOrEqual 5000 holds at 5000 ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));
r = Database.insert(new Lead(LastName = 'n4', Company = 'C', Website = 'w1', NumberOfEmployees = 15, AnnualRevenue = 1000), false);
out.add('21 greaterThan 1000 fails at 1000 ' + r.isSuccess());
r = Database.insert(new Lead(LastName = 'n5', Company = 'C', Website = 'w1', NumberOfEmployees = 9, AnnualRevenue = 2000), false);
out.add('22 below the lower bound ' + r.isSuccess());
r = Database.insert(new Lead(LastName = 'n6', Company = 'C', Website = 'w1', AnnualRevenue = 2000), false);
out.add('23 number blank ' + r.isSuccess());
r = Database.insert(new Lead(LastName = 'n7', Company = 'C', Website = 'w1', NumberOfEmployees = 15, AnnualRevenue = 1000.5), false);
out.add('24 currency with decimals just above the bound ' + r.isSuccess() + (r.getErrors().isEmpty() ? '' : ' ' + r.getErrors()[0].getStatusCode()));
for (String s : out) System.debug(s);
