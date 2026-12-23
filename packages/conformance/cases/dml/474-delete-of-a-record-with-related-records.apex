// What a delete takes with it beyond master-detail: an account's contacts, their tasks and memberships, a child's LastModifiedDate when its lookup is cleared, and the deletes the org refuses because of a related record.
Account a = new Account(Name = 'rel');
insert a;
Contact c = new Contact(LastName = 'rel', AccountId = a.Id);
insert c;
Campaign cam = new Campaign(Name = 'rel');
insert cam;
CampaignMember m = new CampaignMember(CampaignId = cam.Id, ContactId = c.Id);
insert m;
Task t = new Task(Subject = 'rel', WhoId = c.Id);
insert t;
Opportunity o = new Opportunity(Name = 'rel', StageName = 'Prospecting', CloseDate = Date.today(), AccountId = a.Id);
insert o;
OpportunityContactRole role = new OpportunityContactRole(OpportunityId = o.Id, ContactId = c.Id);
insert role;
Sb_Parent__c p = new Sb_Parent__c(Name = 'rel');
insert p;
Sb_Rule__c looker = new Sb_Rule__c(Name = 'rel', Req__c = 'r', ReqPick__c = 'one', Parent__c = p.Id);
insert looker;
Datetime modified = [SELECT LastModifiedDate FROM Sb_Rule__c WHERE Id = :looker.Id].LastModifiedDate;
delete p;
System.debug('modified kept ' + ([SELECT LastModifiedDate FROM Sb_Rule__c WHERE Id = :looker.Id].LastModifiedDate == modified));
delete c;
System.debug('members ' + [SELECT COUNT() FROM CampaignMember WHERE Id = :m.Id] + ' tasks ' + [SELECT COUNT() FROM Task WHERE Id = :t.Id] + ' roles ' + [SELECT COUNT() FROM OpportunityContactRole WHERE Id = :role.Id]);
undelete c;
System.debug('back members ' + [SELECT COUNT() FROM CampaignMember WHERE Id = :m.Id] + ' tasks ' + [SELECT COUNT() FROM Task WHERE Id = :t.Id] + ' roles ' + [SELECT COUNT() FROM OpportunityContactRole WHERE Id = :role.Id]);
delete o;
System.debug('with the opportunity roles ' + [SELECT COUNT() FROM OpportunityContactRole WHERE Id = :role.Id]);

Account held = new Account(Name = 'held');
insert held;
Contact caller = new Contact(LastName = 'caller', AccountId = held.Id);
insert caller;
Case issue = new Case(AccountId = held.Id, ContactId = caller.Id);
insert issue;
String num = [SELECT CaseNumber FROM Case WHERE Id = :issue.Id].CaseNumber;
for (SObject row : new List<SObject>{ caller, held }) {
    try {
        delete row;
        System.debug('deleted ' + row.getSObjectType());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>').replace(num, '<number>'));
    }
}
