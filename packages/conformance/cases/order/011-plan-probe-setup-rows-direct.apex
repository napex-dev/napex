// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the setup rows a developer saves directly (order/007 is the probe for the rows a role and a user create): a role update, a Group insert, update and delete, a GroupMember insert and a
// PermissionSetAssignment insert. They take no trigger, so the probe is what the rows carry (audit fields), the DML statements, and what a refused row leaves behind. Rerunnable: it removes its rows first.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
String suffix = String.valueOf(Datetime.now().getTime());
delete [SELECT Id FROM Group WHERE DeveloperName LIKE 'Ord_Direct_%' AND Type = 'Regular'];
delete [SELECT Id FROM UserRole WHERE DeveloperName LIKE 'Ord_Direct_%'];
PermissionSetGroup psg = [SELECT Id FROM PermissionSetGroup WHERE DeveloperName = 'Sb_Group'];
delete [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :me AND PermissionSetGroupId = :psg.Id];
UserRole r = new UserRole(Name = 'Ord Direct Role', DeveloperName = 'Ord_Direct_Role');
insert r;
Integer s0 = Limits.getDmlStatements();
r.Name = 'Ord Direct Renamed';
r.DeveloperName = 'Ord_Direct_Renamed';
update r;
out.add('1 role update: statements=' + (Limits.getDmlStatements() - s0) + ', groups named by DeveloperName ' + [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id AND DeveloperName = 'Ord_Direct_Renamed']);
s0 = Limits.getDmlStatements();
Group g = new Group(Name = 'Ord Direct Group', DeveloperName = 'Ord_Direct_Group', Type = 'Regular');
insert g;
out.add('2 group insert: statements=' + (Limits.getDmlStatements() - s0) + ', bosses in memory ' + g.DoesIncludeBosses);
Group gb = [SELECT Type, DoesIncludeBosses, OwnerId, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, SystemModstamp FROM Group WHERE Id = :g.Id];
out.add('2 group row: type ' + gb.Type + ', bosses ' + gb.DoesIncludeBosses + ', owner is org ' + (gb.OwnerId == UserInfo.getOrganizationId()) + ', created by me ' + (gb.CreatedById == me) + ', modified by me ' + (gb.LastModifiedById == me)
    + ', created=modified ' + (gb.CreatedDate == gb.LastModifiedDate) + ', modstamp=modified ' + (gb.SystemModstamp == gb.LastModifiedDate));
g.Name = 'Ord Direct Group 2';
update g;
out.add('2 group update: name ' + [SELECT Name FROM Group WHERE Id = :g.Id].Name);
Id roleGroupId = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1].Id;
Database.DeleteResult noDelete = Database.delete(roleGroupId, false);
out.add('2 role group delete: ' + noDelete.isSuccess() + ' ' + (noDelete.isSuccess() ? '' : noDelete.getErrors()[0].getStatusCode() + ' | ' + noDelete.getErrors()[0].getMessage()) + ', role groups ' + [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id]);
s0 = Limits.getDmlStatements();
GroupMember m = new GroupMember(GroupId = g.Id, UserOrGroupId = me);
insert m;
out.add('3 member insert: statements=' + (Limits.getDmlStatements() - s0) + ', members ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :g.Id]);
Database.SaveResult again = Database.insert(new GroupMember(GroupId = g.Id, UserOrGroupId = me), false);
out.add('3 the same member again: ' + again.isSuccess() + ', members ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :g.Id]);
s0 = Limits.getDmlStatements();
PermissionSetAssignment a = new PermissionSetAssignment(AssigneeId = me, PermissionSetGroupId = psg.Id);
insert a;
out.add('4 assignment insert: statements=' + (Limits.getDmlStatements() - s0));
PermissionSetAssignment ab = [SELECT IsActive, IsRevoked, PermissionSetGroupId, SystemModstamp FROM PermissionSetAssignment WHERE Id = :a.Id];
out.add('4 assignment row: active ' + ab.IsActive + ', revoked ' + ab.IsRevoked + ', group ' + (ab.PermissionSetGroupId == psg.Id) + ', modstamp ' + (ab.SystemModstamp != null));
Database.SaveResult neither = Database.insert(new PermissionSetAssignment(AssigneeId = me), false);
out.add('4 assignment with neither set: ' + neither.isSuccess() + ' ' + (neither.isSuccess() ? '' : neither.getErrors()[0].getStatusCode() + ' | ' + neither.getErrors()[0].getMessage()));
delete a;
delete g;
out.add('5 group deleted: ' + [SELECT COUNT() FROM Group WHERE Id = :g.Id] + ', members left ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :g.Id]);
delete r;
for (String s : out) System.debug(s);
