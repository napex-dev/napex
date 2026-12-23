// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for a UserRole update and delete.
// UserRole takes no trigger in the org (SObject type does not allow triggers). Update of a role's name, of its parent (the hierarchy the role Groups follow), and delete of a parent role.
UserRole top = new UserRole(Name = 'Ord Top', DeveloperName = 'Ord_Top');
insert top;
UserRole kid = new UserRole(Name = 'Ord Kid', DeveloperName = 'Ord_Kid');
insert kid;
Integer s0 = Limits.getDmlStatements();
top.Name = 'Ord Top Renamed';
update top;
System.debug('1 rename: statements=' + (Limits.getDmlStatements() - s0));
s0 = Limits.getDmlStatements();
kid.ParentRoleId = top.Id;
update kid;
System.debug('2 reparent: statements=' + (Limits.getDmlStatements() - s0));
s0 = Limits.getDmlStatements();
Database.DeleteResult dr = Database.delete(top, false);
System.debug('3 delete the parent: success=' + dr.isSuccess() + ' statements=' + (Limits.getDmlStatements() - s0) + ' ' + (dr.isSuccess() ? '' : dr.getErrors()[0].getStatusCode() + ' | ' + dr.getErrors()[0].getMessage()));
delete kid;
delete [SELECT Id FROM UserRole WHERE DeveloperName IN ('Ord_Top', 'Ord_Kid')];
