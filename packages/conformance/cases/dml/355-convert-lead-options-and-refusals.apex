// Database.convertLead with the options (an existing account and contact, no opportunity, an opportunity name) and what it refuses.
LeadStatus converted = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1];
Account existing = new Account(Name = 'Sb Existing');
insert existing;
Contact existingContact = new Contact(LastName = 'Babbage', AccountId = existing.Id);
insert existingContact;

Lead one = new Lead(LastName = 'One', Company = 'Sb One');
insert one;
Database.LeadConvert lc = new Database.LeadConvert();
lc.setLeadId(one.Id);
lc.setConvertedStatus(converted.MasterLabel);
lc.setAccountId(existing.Id);
lc.setContactId(existingContact.Id);
lc.setDoNotCreateOpportunity(true);
Database.LeadConvertResult r1 = Database.convertLead(lc);
System.debug('existing: ' + r1.isSuccess() + ' account ' + (r1.getAccountId() == existing.Id) + ' contact ' + (r1.getContactId() == existingContact.Id) + ' opportunity ' + r1.getOpportunityId());
System.debug('accounts named Sb One ' + [SELECT COUNT() FROM Account WHERE Name = 'Sb One'] + ', contacts named One ' + [SELECT COUNT() FROM Contact WHERE LastName = 'One']);

Lead two = new Lead(LastName = 'Two', Company = 'Sb Two');
insert two;
Database.LeadConvert lc2 = new Database.LeadConvert();
lc2.setLeadId(two.Id);
lc2.setConvertedStatus(converted.MasterLabel);
lc2.setOpportunityName('Sb Named Deal');
lc2.setAccountId(existing.Id);
Database.LeadConvertResult r2 = Database.convertLead(lc2);
System.debug('named: ' + r2.isSuccess() + ' ' + [SELECT Name, AccountId FROM Opportunity WHERE Id = :r2.getOpportunityId()].Name + ' on existing ' + ([SELECT AccountId FROM Opportunity WHERE Id = :r2.getOpportunityId()].AccountId == existing.Id));
System.debug('contact of the lead goes to the existing account ' + ([SELECT AccountId FROM Contact WHERE Id = :r2.getContactId()].AccountId == existing.Id));

System.debug('--- refusals');
Database.LeadConvertResult again = Database.convertLead(lc, false);
// The message names the lead's ConvertedDate as M/D/YYYY.
Date day = [SELECT ConvertedDate FROM Lead WHERE Id = :one.Id].ConvertedDate;
String onText = day.month() + '/' + day.day() + '/' + day.year();
System.debug('again: ' + again.isSuccess() + ' ' + again.getErrors()[0].getStatusCode() + ' ' + again.getErrors()[0].getMessage().replace(onText, '<ConvertedDate>'));
try { Database.convertLead(lc); } catch (Exception e) { System.debug('again all or none: ' + e.getTypeName() + ': ' + e.getMessage().replace(onText, '<ConvertedDate>')); }

Lead bad = new Lead(LastName = 'Bad', Company = 'Sb Bad');
insert bad;
Database.LeadConvert lcb = new Database.LeadConvert();
lcb.setLeadId(bad.Id);
lcb.setConvertedStatus('Open - Not Contacted');
Database.LeadConvertResult rb = Database.convertLead(lcb, false);
System.debug('not a converted status: ' + rb.isSuccess() + ' ' + rb.getErrors()[0].getStatusCode() + ' ' + rb.getErrors()[0].getMessage());
Database.LeadConvert lcn = new Database.LeadConvert();
lcn.setLeadId(bad.Id);
try { Database.convertLead(lcn); } catch (Exception e) { System.debug('no status: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.convertLead(new Database.LeadConvert()); } catch (Exception e) { System.debug('no lead: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Database.convertLead((Database.LeadConvert) null); } catch (Exception e) { System.debug('null: ' + e.getTypeName() + ': ' + e.getMessage()); }
List<Database.LeadConvertResult> many = Database.convertLead(new List<Database.LeadConvert>{ lcb }, false);
System.debug('list result ' + many.size() + ' ' + many[0].isSuccess());
