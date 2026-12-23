// A conversion into an account and a contact that exist: which of their fields take the lead's values, and the contact role the new opportunity gets.
Account a = new Account(Name = 'Sb Existing', Phone = '000', BillingCity = 'Kept');
insert a;
Contact c = new Contact(LastName = 'Existing', AccountId = a.Id, Email = 'kept@example.com');
insert c;
Lead l = new Lead(FirstName = 'Ada', LastName = 'Lovelace', Company = 'Sb Analytical', Salutation = 'Ms.', Title = 'Engineer', Email = 'ada@example.com', Phone = '555-1', MobilePhone = '555-2', Website = 'https://sb.example.com',
    Industry = 'Technology', Description = 'About Ada', LeadSource = 'Web', Street = '1 Main', City = 'London', State = 'CA', PostalCode = '12345', Country = 'United States');
insert l;
String status = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel;
Database.LeadConvert lc = new Database.LeadConvert();
lc.setLeadId(l.Id);
lc.setConvertedStatus(status);
lc.setAccountId(a.Id);
lc.setContactId(c.Id);
Database.LeadConvertResult r = Database.convertLead(lc);
Account account = [SELECT Name, Phone, Website, Industry, Description, BillingStreet, BillingCity, BillingState, BillingPostalCode, BillingCountry FROM Account WHERE Id = :a.Id];
System.debug('account ' + account.Name + '|' + account.Phone + '|' + account.Website + '|' + account.Industry + '|' + account.Description + '|' + account.BillingStreet + '|' + account.BillingCity + '|' + account.BillingState + '|' + account.BillingPostalCode + '|' + account.BillingCountry);
Contact contact = [SELECT FirstName, LastName, Salutation, Title, Email, Phone, MobilePhone, Description, LeadSource, MailingStreet, MailingCity, MailingState, MailingPostalCode, MailingCountry FROM Contact WHERE Id = :c.Id];
System.debug('contact ' + contact.FirstName + '|' + contact.LastName + '|' + contact.Salutation + '|' + contact.Title + '|' + contact.Email + '|' + contact.Phone + '|' + contact.MobilePhone + '|' + contact.Description + '|' + contact.LeadSource + '|' + contact.MailingStreet + '|' + contact.MailingCity + '|' + contact.MailingState + '|' + contact.MailingPostalCode + '|' + contact.MailingCountry);
for (OpportunityContactRole role : [SELECT ContactId, Role, IsPrimary FROM OpportunityContactRole WHERE OpportunityId = :r.getOpportunityId()]) {
    System.debug('role ' + (role.ContactId == c.Id) + ' ' + role.Role + ' ' + role.IsPrimary);
}
System.debug('roles ' + [SELECT COUNT() FROM OpportunityContactRole WHERE OpportunityId = :r.getOpportunityId()]);

// A new contact beside an existing account.
Lead second = new Lead(LastName = 'Second', Company = 'Sb Analytical');
insert second;
lc = new Database.LeadConvert();
lc.setLeadId(second.Id);
lc.setConvertedStatus(status);
lc.setAccountId(a.Id);
r = Database.convertLead(lc);
for (OpportunityContactRole role : [SELECT ContactId, Role, IsPrimary FROM OpportunityContactRole WHERE OpportunityId = :r.getOpportunityId()]) {
    System.debug('second role ' + (role.ContactId == r.getContactId()) + ' ' + role.Role + ' ' + role.IsPrimary);
}
System.debug('opportunity contact ' + ([SELECT ContactId FROM Opportunity WHERE Id = :r.getOpportunityId()].ContactId == r.getContactId()));

// The custom lead mapping on an existing account and contact whose mapped fields are empty.
Account bare = new Account(Name = 'Sb Bare');
insert bare;
Contact empty = new Contact(LastName = 'Bare', AccountId = bare.Id);
insert empty;
Lead third = new Lead(LastName = 'Third', Company = 'Sb Analytical', Sb_Src__c = 'from the third lead', Sb_Num__c = 3);
insert third;
lc = new Database.LeadConvert();
lc.setLeadId(third.Id);
lc.setConvertedStatus(status);
lc.setAccountId(bare.Id);
lc.setContactId(empty.Id);
lc.setDoNotCreateOpportunity(true);
Database.convertLead(lc);
Account filled = [SELECT Sb_Dst__c, Sb_Num__c FROM Account WHERE Id = :bare.Id];
System.debug('custom ' + filled.Sb_Dst__c + ' ' + filled.Sb_Num__c + ' ' + [SELECT Sb_Dst__c FROM Contact WHERE Id = :empty.Id].Sb_Dst__c);
