// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
Savepoint sp = Database.setSavepoint();
List<String> names = new List<String>{ 'Q90__a', 'Q90_a', 'Q90a_', '_Q90a', '9Q90', 'Q90 a', 'Q90-a' };
List<PermissionSet> made = new List<PermissionSet>();
for (String n : names) {
    PermissionSet p = new PermissionSet(Name = n, Label = 'q90' + n);
    Database.SaveResult r = Database.insert(p, false);
    System.debug(n + ' ' + (r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
    if (r.isSuccess()) made.add(p);
}
Database.SaveResult u = Database.update(new PermissionSet(Id = made[0].Id, Name = 'Q90__u'), false);
System.debug('update ' + u.isSuccess() + ' ' + (u.isSuccess() ? '' : u.getErrors()[0].getMessage()));
delete made;
System.debug('deleted');
Database.rollback(sp);
