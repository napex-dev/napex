// Field history outside a test: what a merge and a lead conversion write on the records they touch (Account Name and Industry, Contact Title, Lead Company and Status are tracked).
Account master = new Account(Name = 'sbs88h master', Industry = 'Banking');
Account loser = new Account(Name = 'sbs88h loser', Industry = 'Retail');
insert new List<Account>{ master, loser, new Account(Name = 'sbs88h loser two') };
insert new Lead(LastName = 'sbs88h lead', Company = 'sbs88h converted');
insert new List<Contact>{ new Contact(LastName = 'sbs88h kept', Title = 'a'), new Contact(LastName = 'sbs88h lost', Title = 'b') };
insert new List<Lead>{ new Lead(LastName = 'sbs88h lkept', Company = 'sbs88h one'), new Lead(LastName = 'sbs88h llost', Company = 'sbs88h two') };
Account existing = new Account(Name = 'sbs88h existing');
insert existing;
insert new Contact(LastName = 'sbs88h present', AccountId = existing.Id);
insert new Lead(LastName = 'sbs88h present', Company = 'sbs88h into', Title = 'filled');
// next transaction
Contact kept = [SELECT Id FROM Contact WHERE LastName = 'sbs88h kept'];
kept.Title = 'c';
update kept;
Lead renamed = [SELECT Id FROM Lead WHERE LastName = 'sbs88h lkept'];
renamed.Company = 'sbs88h three';
update renamed;
// next transaction
Account master = [SELECT Id FROM Account WHERE Name = 'sbs88h master'];
Account loser = [SELECT Id, Name FROM Account WHERE Name = 'sbs88h loser'];
master.Industry = null;
master.Name = 'sbs88h master renamed';
merge master new List<Account>{ loser, [SELECT Id, Name FROM Account WHERE Name = 'sbs88h loser two'] };
merge [SELECT Id FROM Contact WHERE LastName = 'sbs88h kept'][0] [SELECT Id, LastName FROM Contact WHERE LastName = 'sbs88h lost'][0];
merge [SELECT Id FROM Lead WHERE LastName = 'sbs88h lkept'][0] [SELECT Id, LastName FROM Lead WHERE LastName = 'sbs88h llost'][0];
Lead l = [SELECT Id FROM Lead WHERE LastName = 'sbs88h lead'];
Database.LeadConvert lc = new Database.LeadConvert();
lc.setLeadId(l.Id);
lc.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
lc.setDoNotCreateOpportunity(true);
Database.convertLead(lc);
Contact present = [SELECT Id, AccountId FROM Contact WHERE LastName = 'sbs88h present'];
Database.LeadConvert adding = new Database.LeadConvert();
adding.setLeadId([SELECT Id FROM Lead WHERE Company = 'sbs88h into'].Id);
adding.setAccountId(present.AccountId);
adding.setContactId(present.Id);
adding.setConvertedStatus(lc.getConvertedStatus());
adding.setDoNotCreateOpportunity(true);
Database.convertLead(adding);
// next transaction
Datetime since = [SELECT CreatedDate FROM Account WHERE Name = 'sbs88h master renamed'].CreatedDate;
List<String> out = new List<String>();
Map<Id, Account> accounts = new Map<Id, Account>([SELECT Name FROM Account WHERE Name LIKE 'sbs88h%' AND CreatedDate >= :since ALL ROWS]);
for (AccountHistory h : [SELECT AccountId, Field, DataType, OldValue, NewValue, IsDeleted FROM AccountHistory WHERE AccountId IN :accounts.keySet() ALL ROWS]) {
    out.add('account ' + accounts.get(h.AccountId).Name + ' | ' + h.Field + ' | ' + h.DataType + ' | ' + h.OldValue + ' | ' + h.NewValue + ' | ' + h.IsDeleted);
}
Map<Id, Contact> contacts = new Map<Id, Contact>([SELECT LastName FROM Contact WHERE LastName LIKE 'sbs88h%' AND CreatedDate >= :since ALL ROWS]);
for (ContactHistory h : [SELECT ContactId, Field, DataType, OldValue, NewValue, IsDeleted FROM ContactHistory WHERE ContactId IN :contacts.keySet() ALL ROWS]) {
    out.add('contact ' + contacts.get(h.ContactId).LastName + ' | ' + h.Field + ' | ' + h.DataType + ' | ' + h.OldValue + ' | ' + h.NewValue + ' | ' + h.IsDeleted);
}
Map<Id, Lead> leads = new Map<Id, Lead>([SELECT LastName FROM Lead WHERE LastName LIKE 'sbs88h%' AND CreatedDate >= :since ALL ROWS]);
for (LeadHistory h : [SELECT LeadId, Field, DataType, OldValue, NewValue, IsDeleted FROM LeadHistory WHERE LeadId IN :leads.keySet() ALL ROWS]) {
    out.add('lead ' + leads.get(h.LeadId).LastName + ' | ' + h.Field + ' | ' + h.DataType + ' | ' + h.OldValue + ' | ' + h.NewValue + ' | ' + h.IsDeleted);
}
out.sort();
for (String line : out) {
    System.debug(line);
}
