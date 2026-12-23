// variant: multi-account-contacts
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the AccountContactRelation a Contact creates (Contacts to Multiple Accounts on): on insert with an Account (1), on a change of Account (2),
// when its validation rule refuses (3: the rule Contact_Refused in org/variant-source/multi-account-contacts, a Contact whose LastName holds "Refuse"), and with no Account (4).
// Recorded in sandbar-conformance-acr (Contacts to Multiple Accounts enabled by hand in Setup). Triggers: classes/Ctc_*, printing while Ctc_Trace.enabled.
List<String> out = new List<String>();
Account a1 = new Account(Name = 'Acr A1');
Account a2 = new Account(Name = 'Acr A2');
insert new List<Account>{a1, a2};
Integer s0 = Limits.getDmlStatements();
Ctc_Trace.enabled = true;
Contact c = new Contact(LastName = 'Probe', AccountId = a1.Id);
insert c;
Ctc_Trace.enabled = false;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0));
for (AccountContactRelation r : [SELECT AccountId, ContactId, IsDirect, IsActive, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, Roles FROM AccountContactRelation WHERE ContactId = :c.Id]) {
    out.add('1 relation: a1=' + (r.AccountId == a1.Id) + ' direct=' + r.IsDirect + ' active=' + r.IsActive + ' roles=' + r.Roles + ' created by me=' + (r.CreatedById == UserInfo.getUserId()) + ' created=modified ' + (r.CreatedDate == r.LastModifiedDate));
}
Ctc_Trace.enabled = true;
Contact moved = new Contact(Id = c.Id, AccountId = a2.Id);
update moved;
Ctc_Trace.enabled = false;
for (AccountContactRelation r : [SELECT AccountId, IsDirect, IsActive FROM AccountContactRelation WHERE ContactId = :c.Id ORDER BY AccountId]) {
    out.add('2 after move: ' + (r.AccountId == a1.Id ? 'a1' : 'a2') + ' direct=' + r.IsDirect + ' active=' + r.IsActive);
}
Ctc_Trace.enabled = true;
Database.SaveResult refused = Database.insert(new Contact(LastName = 'RefuseMe', AccountId = a1.Id), false);
Ctc_Trace.enabled = false;
out.add('3 refused: success=' + refused.isSuccess() + ' ' + (refused.isSuccess() ? '' : refused.getErrors()[0].getStatusCode() + ' | ' + refused.getErrors()[0].getMessage()));
out.add('3 contacts named RefuseMe: ' + [SELECT COUNT() FROM Contact WHERE LastName = 'RefuseMe']);
Ctc_Trace.enabled = true;
insert new Contact(LastName = 'NoAccount');
Ctc_Trace.enabled = false;
out.add('4 no account: relations ' + [SELECT COUNT() FROM AccountContactRelation WHERE Contact.LastName = 'NoAccount']);
Ctc_Trace.enabled = true;
update new Contact(Id = c.Id, AccountId = a1.Id);
Ctc_Trace.enabled = false;
for (AccountContactRelation r : [SELECT AccountId, IsDirect, IsActive FROM AccountContactRelation WHERE ContactId = :c.Id ORDER BY AccountId]) {
    out.add('5 move back: ' + (r.AccountId == a1.Id ? 'a1' : 'a2') + ' direct=' + r.IsDirect + ' active=' + r.IsActive);
}
Ctc_Trace.enabled = true;
Database.SaveResult removed = Database.update(new Contact(Id = c.Id, AccountId = null), false);
Ctc_Trace.enabled = false;
out.add('6 account removed: success=' + removed.isSuccess() + ' ' + (removed.isSuccess() ? '' : removed.getErrors()[0].getStatusCode() + ' | ' + removed.getErrors()[0].getMessage()));
for (AccountContactRelation r : [SELECT AccountId, IsDirect, IsActive FROM AccountContactRelation WHERE ContactId = :c.Id ORDER BY AccountId]) {
    out.add('6 account removed: ' + (r.AccountId == a1.Id ? 'a1' : 'a2') + ' direct=' + r.IsDirect + ' active=' + r.IsActive);
}
Ctc_Trace.enabled = true;
delete c;
Ctc_Trace.enabled = false;
out.add('7 deleted contact: relations ' + [SELECT COUNT() FROM AccountContactRelation WHERE ContactId = :c.Id]);
for (String s : out) System.debug(s);
