// variant: person-accounts
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the person contact an Account insert creates when it sets LastName (stories 13, 46). Account triggers fire, Contact triggers do not.
// The same insert with Name makes a business account and no contact. Triggers: classes/Per_AccTrg and Per_ConTrg print while Per_Trace.enabled.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Per_Trace.enabled = true;
Integer s0 = Limits.getDmlStatements();
Account p = new Account(FirstName = 'Pia', LastName = 'Person');
insert p;
Per_Trace.enabled = false;
out.add('1 person insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory name=' + p.Name + ' id=' + (p.Id != null));
Map<String, Schema.RecordTypeInfo> types = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName();
Account stored = [SELECT RecordTypeId, FirstName, LastName, IsPersonAccount, PersonContactId, CreatedById, LastModifiedById, OwnerId FROM Account WHERE Id = :p.Id];
out.add('1 person: person type ' + (stored.RecordTypeId == types.get('PersonAccount').getRecordTypeId()) + ' first=' + stored.FirstName + ' last=' + stored.LastName + ' person=' + stored.IsPersonAccount + ' contact=' + (stored.PersonContactId != null)
    + ' created by me ' + (stored.CreatedById == me) + ' owner me ' + (stored.OwnerId == me));
List<Contact> cs = [SELECT FirstName, LastName, AccountId, IsPersonAccount, CreatedById, LastModifiedById, OwnerId FROM Contact WHERE AccountId = :p.Id];
out.add('1 person contacts ' + cs.size());
if (cs.size() == 1) {
    out.add('1 contact: id matches ' + (cs[0].Id == stored.PersonContactId) + ' first=' + cs[0].FirstName + ' last=' + cs[0].LastName + ' person=' + cs[0].IsPersonAccount
        + ' created by me ' + (cs[0].CreatedById == me) + ' owner me ' + (cs[0].OwnerId == me));
}
Per_Trace.enabled = true;
s0 = Limits.getDmlStatements();
Account b = new Account(Name = 'Business');
insert b;
Per_Trace.enabled = false;
out.add('2 business insert: statements=' + (Limits.getDmlStatements() - s0));
Account bStored = [SELECT RecordTypeId, Name, IsPersonAccount, PersonContactId FROM Account WHERE Id = :b.Id];
out.add('2 business: name=' + bStored.Name + ' business type ' + (bStored.RecordTypeId == types.get('Business_Account').getRecordTypeId()) + ' person=' + bStored.IsPersonAccount + ' contact=' + (bStored.PersonContactId != null));
out.add('2 contacts ' + [SELECT COUNT() FROM Contact WHERE AccountId = :b.Id]);
Database.SaveResult none = Database.insert(new Account(), false);
out.add('3 neither Name nor LastName: success=' + none.isSuccess() + ' ' + (none.isSuccess() ? '' : none.getErrors()[0].getStatusCode() + ' | ' + none.getErrors()[0].getMessage() + ' | ' + none.getErrors()[0].getFields()));
for (String s : out) System.debug(s);
