// Database.convertLead: the account, contact and opportunity a converted lead makes and the values they take from it, the lead's own state afterwards, and the result.
Lead l = new Lead(FirstName = 'Ada', LastName = 'Lovelace', Company = 'Sb Analytical', Salutation = 'Ms.', Title = 'Engineer', Email = 'ada@example.com', Phone = '555-1', MobilePhone = '555-2', Website = 'https://sb.example.com',
    Industry = 'Technology', AnnualRevenue = 1000, NumberOfEmployees = 12, Rating = 'Hot', Description = 'About Ada', LeadSource = 'Web', Street = '1 Main', City = 'London', State = 'CA', PostalCode = '12345', Country = 'United States');
insert l;
LeadStatus converted = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1];
System.debug('converted status ' + converted.MasterLabel);
Database.LeadConvert lc = new Database.LeadConvert();
lc.setLeadId(l.Id);
lc.setConvertedStatus(converted.MasterLabel);
Database.LeadConvertResult r = Database.convertLead(lc);
System.debug('success ' + r.isSuccess() + ' errors ' + r.getErrors().size());
System.debug('ids ' + (r.getLeadId() == l.Id) + ' ' + (r.getAccountId() != null) + ' ' + (r.getContactId() != null) + ' ' + (r.getOpportunityId() != null));
Account a = [SELECT Name, Phone, Website, Industry, AnnualRevenue, NumberOfEmployees, Rating, Description, BillingStreet, BillingCity, BillingState, BillingPostalCode, BillingCountry, OwnerId, LastModifiedById FROM Account WHERE Id = :r.getAccountId()];
System.debug('account ' + a.Name + '|' + a.Phone + '|' + a.Website + '|' + a.Industry + '|' + a.AnnualRevenue + '|' + a.NumberOfEmployees + '|' + a.Rating + '|' + a.Description + '|' + a.BillingStreet + '|' + a.BillingCity + '|' + a.BillingState + '|' + a.BillingPostalCode + '|' + a.BillingCountry + '|owner is me ' + (a.OwnerId == UserInfo.getUserId()));
Contact c = [SELECT FirstName, LastName, Salutation, Title, Email, Phone, MobilePhone, Description, LeadSource, MailingStreet, MailingCity, MailingState, MailingPostalCode, MailingCountry, AccountId, OwnerId FROM Contact WHERE Id = :r.getContactId()];
System.debug('contact ' + c.FirstName + '|' + c.LastName + '|' + c.Salutation + '|' + c.Title + '|' + c.Email + '|' + c.Phone + '|' + c.MobilePhone + '|' + c.Description + '|' + c.LeadSource + '|' + c.MailingStreet + '|' + c.MailingCity + '|' + c.MailingState + '|' + c.MailingPostalCode + '|' + c.MailingCountry + '|account ok ' + (c.AccountId == r.getAccountId()));
Opportunity o = [SELECT Name, StageName, CloseDate, AccountId, LeadSource, Amount, OwnerId, IsClosed FROM Opportunity WHERE Id = :r.getOpportunityId()];
Date quarterEnd = Date.newInstance(Date.today().year(), ((Date.today().month() - 1) / 3) * 3 + 1, 1).addMonths(3).addDays(-1);
System.debug('opportunity ' + o.Name + '|' + o.StageName + '|closes at the end of the quarter ' + (o.CloseDate == quarterEnd) + '|' + (o.AccountId == r.getAccountId()) + '|' + o.LeadSource + '|' + o.Amount + '|' + o.IsClosed);
Lead after = [SELECT IsConverted, Status, ConvertedAccountId, ConvertedContactId, ConvertedOpportunityId, ConvertedDate FROM Lead WHERE Id = :l.Id];
System.debug('lead ' + after.IsConverted + '|' + after.Status + '|' + (after.ConvertedAccountId == r.getAccountId()) + '|' + (after.ConvertedContactId == r.getContactId()) + '|' + (after.ConvertedOpportunityId == r.getOpportunityId()) + '|' + (after.ConvertedDate == Date.today()));
