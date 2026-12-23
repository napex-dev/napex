// Duplicate rule conditions on standard fields, with blank values. Contact.Sb_Filt_Contact checks a Contact whose LeadSource equals 'Web';
// Lead.Sb_Filt_Lead checks a Lead whose Email is not blank and whose LeadSource is not 'Web'. Both find records with the same Title.
List<String> out = new List<String>();
String t = '';

insert new Contact(LastName = 'c0', Title = 'T1', LeadSource = 'Web');
Database.SaveResult c1 = Database.insert(new Contact(LastName = 'c1', Title = 'T1', LeadSource = 'Web'), false);
out.add('1 equals, picklist set to it ' + c1.isSuccess() + (c1.getErrors().isEmpty() ? '' : ' ' + c1.getErrors()[0].getStatusCode() + ' ' + c1.getErrors()[0].getMessage()));
Database.SaveResult c2 = Database.insert(new Contact(LastName = 'c2', Title = 'T1', LeadSource = 'Other'), false);
out.add('2 equals, picklist set to another value ' + c2.isSuccess() + (c2.getErrors().isEmpty() ? '' : ' ' + c2.getErrors()[0].getStatusCode()));
Database.SaveResult c3 = Database.insert(new Contact(LastName = 'c3', Title = 'T1'), false);
out.add('3 equals, picklist blank ' + c3.isSuccess() + (c3.getErrors().isEmpty() ? '' : ' ' + c3.getErrors()[0].getStatusCode()));
insert new Contact(LastName = 'c4', Title = 'T2');
Database.SaveResult c5 = Database.insert(new Contact(LastName = 'c5', Title = 'T2', LeadSource = 'Web'), false);
out.add('4 equals, stored record has a blank picklist ' + c5.isSuccess() + (c5.getErrors().isEmpty() ? '' : ' ' + c5.getErrors()[0].getStatusCode()));

insert new Lead(LastName = 'l0', Company = 'Co', Title = 'L1', Email = 'l0@example.com', LeadSource = 'Other');
Database.SaveResult l1 = Database.insert(new Lead(LastName = 'l1', Company = 'Co', Title = 'L1', Email = 'l1@example.com', LeadSource = 'Other'), false);
out.add('5 notEqual blank and notEqual Web, both met ' + l1.isSuccess() + (l1.getErrors().isEmpty() ? '' : ' ' + l1.getErrors()[0].getStatusCode() + ' ' + l1.getErrors()[0].getMessage()));
Database.SaveResult l2 = Database.insert(new Lead(LastName = 'l2', Company = 'Co', Title = 'L1', LeadSource = 'Other'), false);
out.add('6 email blank ' + l2.isSuccess() + (l2.getErrors().isEmpty() ? '' : ' ' + l2.getErrors()[0].getStatusCode()));
Database.SaveResult l3 = Database.insert(new Lead(LastName = 'l3', Company = 'Co', Title = 'L1', Email = 'l3@example.com'), false);
out.add('7 email set, picklist blank ' + l3.isSuccess() + (l3.getErrors().isEmpty() ? '' : ' ' + l3.getErrors()[0].getStatusCode()));
Database.SaveResult l4 = Database.insert(new Lead(LastName = 'l4', Company = 'Co', Title = 'L1', Email = 'l4@example.com', LeadSource = 'Web'), false);
out.add('8 email set, picklist is Web ' + l4.isSuccess() + (l4.getErrors().isEmpty() ? '' : ' ' + l4.getErrors()[0].getStatusCode()));
Database.SaveResult l5 = Database.insert(new Lead(LastName = 'l5', Company = 'Co', Title = 'L1', Email = '', LeadSource = 'Other'), false);
out.add('9 email set to empty text ' + l5.isSuccess() + (l5.getErrors().isEmpty() ? '' : ' ' + l5.getErrors()[0].getStatusCode()));
for (String s : out) System.debug(s);
