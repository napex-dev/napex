// Converting a lead on an object with a validation rule, a before-save flow, a workflow field update, an after-save flow and update triggers: what runs, how a refusal reads and what it leaves.
String status = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel;
List<Lead> leads = new List<Lead>();
for (String title : new List<String>{ 'Sbg refuse', 'Sbg refuse', 'plain', 'Sbg refuse', 'Sbg auto', 'plain', 'plain', 'plain', 'plain' }) {
    leads.add(new Lead(LastName = 'sbg911 ' + leads.size(), Company = 'sbg911 co ' + leads.size(), Title = title, Description = 'd'));
}
insert leads;
List<Database.LeadConvert> converts = new List<Database.LeadConvert>();
for (Lead l : leads) {
    Database.LeadConvert lc = new Database.LeadConvert();
    lc.setLeadId(l.Id);
    lc.setConvertedStatus(status);
    lc.setDoNotCreateOpportunity(true);
    converts.add(lc);
}
System.debug('--- refused by the rule');
Database.LeadConvertResult r = Database.convertLead(converts[0], false);
System.debug('success ' + r.isSuccess() + ' account ' + r.getAccountId());
for (Database.Error error : r.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage() + ' ' + error.getFields());
System.debug('converted ' + [SELECT IsConverted FROM Lead WHERE Id = :leads[0].Id].IsConverted + ' accounts ' + [SELECT COUNT() FROM Account WHERE Name = 'sbg911 co 0']);
try { Database.convertLead(converts[1]); } catch (DmlException e) { System.debug(e.getMessage()); }
System.debug('--- a list with one refused');
for (Database.LeadConvertResult one : Database.convertLead(new List<Database.LeadConvert>{ converts[2], converts[3] }, false)) {
    System.debug('success ' + one.isSuccess());
    for (Database.Error error : one.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage() + ' ' + error.getFields());
}
System.debug('--- flows and workflow');
Database.convertLead(converts[4]);
Lead stored = [SELECT IsConverted, Description, Rating FROM Lead WHERE Id = :leads[4].Id];
System.debug('converted ' + stored.IsConverted + ' description ' + stored.Description + ' rating ' + stored.Rating);
System.debug('after flow tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'Sbg after sbg911 4']);
System.debug('--- addError in the triggers');
Integer n = 5;
for (String step : new List<String>{ 'add before update', 'add after update' }) {
    Dml_Guard.refuse = step;
    Database.LeadConvertResult refused = Database.convertLead(converts[n], false);
    Dml_Guard.refuse = null;
    System.debug(step + ' success ' + refused.isSuccess());
    for (Database.Error error : refused.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage() + ' ' + error.getFields());
    System.debug('converted ' + [SELECT IsConverted FROM Lead WHERE Id = :leads[n].Id].IsConverted + ' accounts ' + [SELECT COUNT() FROM Account WHERE Name = :('sbg911 co ' + n)]);
    n++;
}
System.debug('--- addError on one of a list');
Dml_Guard.refuse = 'add before update';
Dml_Guard.only = leads[8].Id;
for (Database.LeadConvertResult one : Database.convertLead(new List<Database.LeadConvert>{ converts[7], converts[8] }, false)) {
    System.debug('success ' + one.isSuccess());
    for (Database.Error error : one.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage() + ' ' + error.getFields());
}
System.debug('accounts ' + [SELECT COUNT() FROM Account WHERE Name IN ('sbg911 co 7', 'sbg911 co 8')]);
System.debug('--- a trigger makes the lead a duplicate the rule blocks');
List<Lead> twins = new List<Lead>{
    new Lead(LastName = 'sbg911 twin a', Company = 'sbg911 twin', Email = 'sbg911a@example.com', LeadSource = 'Other'),
    new Lead(LastName = 'sbg911 twin b', Company = 'sbg911 twin', Email = 'sbg911b@example.com', LeadSource = 'Other'),
    new Lead(LastName = 'sbg911 twin c', Company = 'sbg911 twin', Title = 'Sbg twin', Email = 'sbg911c@example.com', LeadSource = 'Other')
};
insert twins;
Dml_Guard.retitle = 'Sbg twin';
Database.SaveResult plain = Database.update(new Lead(Id = twins[0].Id), false);
System.debug('plain update ' + plain.isSuccess() + (plain.isSuccess() ? '' : ' ' + plain.getErrors()[0].getStatusCode()));
Database.LeadConvert twin = new Database.LeadConvert();
twin.setLeadId(twins[1].Id);
twin.setConvertedStatus(status);
twin.setDoNotCreateOpportunity(true);
Database.LeadConvertResult converted = Database.convertLead(twin, false);
System.debug('success ' + converted.isSuccess());
for (Database.Error error : converted.getErrors()) System.debug(error.getStatusCode() + ' ' + error.getMessage());
Dml_Guard.retitle = null;
