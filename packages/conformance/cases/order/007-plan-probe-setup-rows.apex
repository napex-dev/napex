// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the records a UserRole insert creates (its Groups: 1, 2) and a User insert creates (its PermissionSetAssignment: 3, 4).
// Group and PermissionSetAssignment take no trigger, so the probe is what the rows carry (audit fields, owner), the DML statements, and what a refused save leaves behind.
// The org has two licenses: the probe user is deactivated before the refused insert (the license check comes first) and stays deactivated, so that the case can be recorded again.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
String suffix = String.valueOf(Datetime.now().getTime());
Integer s0 = Limits.getDmlStatements();
UserRole r = new UserRole(Name = 'Ord Probe Role', DeveloperName = 'Ord_Probe_Role_' + suffix);
insert r;
out.add('1 role insert: statements=' + (Limits.getDmlStatements() - s0));
UserRole rb = [SELECT OpportunityAccessForAccountOwner, DeveloperName FROM UserRole WHERE Id = :r.Id];
out.add('1 role fills: access=' + rb.OpportunityAccessForAccountOwner + ', in memory ' + r.OpportunityAccessForAccountOwner);
for (Group g : [SELECT Type, CreatedById, CreatedDate, LastModifiedById, LastModifiedDate, SystemModstamp, OwnerId FROM Group WHERE RelatedId = :r.Id ORDER BY Type]) {
    out.add('1 group ' + g.Type + ': created by me ' + (g.CreatedById == me) + ', modified by me ' + (g.LastModifiedById == me) + ', created=modified ' + (g.CreatedDate == g.LastModifiedDate)
        + ', modstamp=modified ' + (g.SystemModstamp == g.LastModifiedDate) + ', owner is org ' + (g.OwnerId == UserInfo.getOrganizationId()));
}
Integer groups = [SELECT COUNT() FROM Group];
Database.SaveResult noName = Database.insert(new UserRole(DeveloperName = 'Ord_Probe_NoName_' + suffix), false);
out.add('2 role without Name: success=' + noName.isSuccess() + ' ' + (noName.isSuccess() ? '' : noName.getErrors()[0].getStatusCode() + ' | ' + noName.getErrors()[0].getMessage()) + ', groups added ' + ([SELECT COUNT() FROM Group] - groups));
Integer s1 = Limits.getDmlStatements();
List<Database.SaveResult> two = Database.insert(new List<UserRole>{ new UserRole(Name = 'Ord Probe Two A', DeveloperName = 'Ord_Probe_Two_A_' + suffix), new UserRole(Name = 'Ord Probe Two B', DeveloperName = 'Ord_Probe_Two_B_' + suffix) }, false);
out.add('2 two roles: ' + two[0].isSuccess() + ' ' + two[1].isSuccess() + ', groups added ' + ([SELECT COUNT() FROM Group] - groups) + ', statements=' + (Limits.getDmlStatements() - s1));
Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
Integer assigned = [SELECT COUNT() FROM PermissionSetAssignment];
s0 = Limits.getDmlStatements();
User u = new User(LastName = 'OrdProbe', Alias = 'ordp', Email = 'ordprobe@example.com', Username = 'ordprobe.' + suffix + '@example.com.sbx', ProfileId = p.Id,
    TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
insert u;
out.add('3 user insert: statements=' + (Limits.getDmlStatements() - s0) + ', assignments added ' + ([SELECT COUNT() FROM PermissionSetAssignment] - assigned));
User ub = [SELECT CommunityNickname FROM User WHERE Id = :u.Id];
out.add('3 user fills: nickname null ' + (ub.CommunityNickname == null) + ', is ' + (ub.CommunityNickname == null ? '' : ub.CommunityNickname.left(4) + ' length ' + ub.CommunityNickname.length()) + ', in memory ' + u.CommunityNickname);
for (PermissionSetAssignment a : [SELECT PermissionSet.IsOwnedByProfile, IsActive, IsRevoked, SystemModstamp FROM PermissionSetAssignment WHERE AssigneeId = :u.Id]) {
    out.add('3 assignment: owned by profile ' + a.PermissionSet.IsOwnedByProfile + ', active ' + a.IsActive + ', revoked ' + a.IsRevoked + ', modstamp ' + (a.SystemModstamp != null));
}
u.IsActive = false;
update u;
assigned = [SELECT COUNT() FROM PermissionSetAssignment];
Database.SaveResult bad = Database.insert(new User(Alias = 'ordq', Email = 'ordprobe2@example.com', Username = 'ordprobe2.' + suffix + '@example.com.sbx', ProfileId = p.Id,
    TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US'), false);
out.add('4 user without LastName: success=' + bad.isSuccess() + ' ' + (bad.isSuccess() ? '' : String.valueOf(bad.getErrors()[0].getStatusCode())) + ', assignments added ' + ([SELECT COUNT() FROM PermissionSetAssignment] - assigned));
for (String s : out) System.debug(s);
