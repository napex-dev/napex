// errors of a merge and a conversion: say what the case shows, then show each value with System.debug, one per line.
void show(Database.MergeResult r) {
    System.debug('success ' + r.isSuccess());
    for (Database.Error e : r.getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
}
void merged(String about, Account master, Account loser) {
    System.debug(about);
    show(Database.merge(master, loser, false));
    try {
        merge master loser;
    } catch (DmlException d) {
        System.debug(d.getMessage().replaceAll('[a-zA-Z0-9]{18}', '<id>'));
        for (Integer i = 0; i < d.getNumDml(); i++) System.debug(d.getDmlStatusCode(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
    }
}
Account m1 = new Account(Name = 'sbg1178 m1');
Account l1 = new Account(Name = 'E418 before delete fields');
Account m2 = new Account(Name = 'sbg1178 m2');
Account l2 = new Account(Name = 'sbg1178 l2');
Account m3 = new Account(Name = 'sbg1178 m3');
Account l3 = new Account(Name = 'sbg1178 l3');
insert new List<Account>{ m1, l1, m2, l2, m3, l3 };
Dml_Errors.gated = true;
merged('a loser a trigger refuses', m1, l1);
m2.Name = 'E418 before update fields';
merged('a master a trigger refuses', m2, l2);
Dml_Errors.gated = false;
m3.Site = 'Sbg refuse';
m3.AccountNumber = 'Sbg two';
merged('a master two rules refuse', m3, l3);
Dml_Errors.gated = true;
Lead lead = new Lead(LastName = 'sbg1178', Company = 'E418 before insert fields');
insert lead;
Database.LeadConvert convert = new Database.LeadConvert();
convert.setLeadId(lead.Id);
convert.setConvertedStatus([SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1].MasterLabel);
convert.setDoNotCreateOpportunity(true);
Database.LeadConvertResult converted = Database.convertLead(convert, false);
System.debug('a conversion whose account a trigger refuses ' + converted.isSuccess());
for (Database.Error e : converted.getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
try {
    Database.convertLead(convert);
} catch (DmlException d) {
    System.debug(d.getMessage().replaceAll('[a-zA-Z0-9]{18}', '<id>'));
    for (Integer i = 0; i < d.getNumDml(); i++) System.debug(d.getDmlStatusCode(i) + ' | ' + d.getDmlMessage(i) + ' | ' + d.getDmlFieldNames(i));
}
Dml_Errors.gated = false;
Lead ruled = new Lead(LastName = 'sbg1178 ruled', Company = 'sbg two', Title = 'Sbg refuse');
insert ruled;
Database.LeadConvert second = new Database.LeadConvert();
second.setLeadId(ruled.Id);
second.setConvertedStatus(convert.getConvertedStatus());
second.setDoNotCreateOpportunity(true);
System.debug('a conversion of a lead two rules refuse');
for (Database.Error e : Database.convertLead(second, false).getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
try {
    Database.convertLead(second);
} catch (DmlException d) {
    System.debug(d.getMessage().replaceAll('[a-zA-Z0-9]{18}', '<id>'));
    System.debug(d.getNumDml());
}
