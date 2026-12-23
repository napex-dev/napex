// The mapping of custom lead fields on a conversion (LeadConvertSettings: Sb_Src__c to Account, Contact and Opportunity Sb_Dst__c, Sb_Num__c to Account Sb_Num__c): what each new record takes, a blank, and an account the conversion uses as it is.
LeadStatus converted = [SELECT MasterLabel FROM LeadStatus WHERE IsConverted = true LIMIT 1];
Database.LeadConvertResult convert(Lead l, Id accountId) {
    Database.LeadConvert lc = new Database.LeadConvert();
    lc.setLeadId(l.Id);
    lc.setConvertedStatus(converted.MasterLabel);
    if (accountId != null) lc.setAccountId(accountId);
    return Database.convertLead(lc);
}
Lead full = new Lead(LastName = 'Mapped', Company = 'Sb Mapped', Sb_Src__c = 'from the lead', Sb_Num__c = 12.5);
Lead blank = new Lead(LastName = 'Blank', Company = 'Sb Blank');
insert new List<Lead>{ full, blank };
Database.LeadConvertResult r = convert(full, null);
Account a = [SELECT Sb_Dst__c, Sb_Num__c FROM Account WHERE Id = :r.getAccountId()];
Contact c = [SELECT Sb_Dst__c FROM Contact WHERE Id = :r.getContactId()];
Opportunity o = [SELECT Sb_Dst__c FROM Opportunity WHERE Id = :r.getOpportunityId()];
System.debug('new records: account ' + a.Sb_Dst__c + ' ' + a.Sb_Num__c + ' | contact ' + c.Sb_Dst__c + ' | opportunity ' + o.Sb_Dst__c);
Database.LeadConvertResult rb = convert(blank, null);
Account ab = [SELECT Sb_Dst__c, Sb_Num__c FROM Account WHERE Id = :rb.getAccountId()];
System.debug('blank lead: account ' + ab.Sb_Dst__c + ' ' + ab.Sb_Num__c);
Account existing = new Account(Name = 'Sb Existing', Sb_Dst__c = 'keep', Sb_Num__c = 1);
insert existing;
Lead second = new Lead(LastName = 'Second', Company = 'Sb Second', Sb_Src__c = 'from the second lead', Sb_Num__c = 99);
insert second;
Database.LeadConvertResult ri = convert(second, existing.Id);
Account ae = [SELECT Sb_Dst__c, Sb_Num__c FROM Account WHERE Id = :existing.Id];
Contact ce = [SELECT Sb_Dst__c FROM Contact WHERE Id = :ri.getContactId()];
System.debug('existing account: ' + ae.Sb_Dst__c + ' ' + ae.Sb_Num__c + ' | its contact ' + ce.Sb_Dst__c);
