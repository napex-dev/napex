// variant: person-accounts
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// One insert mixing business and person accounts (story 46a): Account triggers run once over both lists, and only the person rows get a person contact,
// whose save runs no Contact triggers.
List<String> out = new List<String>();
Per_Trace.enabled = true;
Integer s0 = Limits.getDmlStatements();
List<Account> rows = new List<Account>{
    new Account(Name = 'Biz A'),
    new Account(FirstName = 'Pia', LastName = 'Person'),
    new Account(Name = 'Biz B'),
    new Account(LastName = 'Solo')
};
insert rows;
Per_Trace.enabled = false;
out.add('statements=' + (Limits.getDmlStatements() - s0));
for (Integer i = 0; i < rows.size(); i++) {
    Account a = [SELECT IsPersonAccount, PersonContactId FROM Account WHERE Id = :rows[i].Id];
    out.add('row ' + i + ': person=' + a.IsPersonAccount + ' contact=' + (a.PersonContactId != null));
}
out.add('contacts ' + [SELECT COUNT() FROM Contact WHERE AccountId IN :rows]);
for (String s : out) System.debug(s);
