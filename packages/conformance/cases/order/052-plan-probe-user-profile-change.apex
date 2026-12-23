// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for a User update that changes the profile: the DML statements it counts, and what becomes of the profile's permission set assignment. Rolled back.
Savepoint sp = Database.setSavepoint();
List<String> out = new List<String>();
Map<String, Id> profiles = new Map<String, Id>();
for (Profile p : [SELECT Name FROM Profile WHERE Name IN ('Standard User', 'Contract Manager')]) profiles.put(p.Name, p.Id);
String username = 'sbmoved.' + UserInfo.getOrganizationId() + '@sb-profile-assignment.example.com';
User u = new User(Alias = 'sbmov', Email = 'sbmoved@sb.example.com', EmailEncodingKey = 'UTF-8', LastName = 'Sbmoved', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', ProfileId = profiles.get('Standard User'), TimeZoneSidKey = 'GMT', Username = username);
insert u;
Id first = [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :u.Id].Id;
Integer before = Limits.getDmlStatements();
u.ProfileId = profiles.get('Contract Manager');
update u;
out.add('statements ' + (Limits.getDmlStatements() - before));
List<PermissionSetAssignment> rows = [SELECT IsActive, IsRevoked, PermissionSet.Profile.Name, SystemModstamp FROM PermissionSetAssignment WHERE AssigneeId = :u.Id];
out.add('rows ' + rows.size() + ' of ' + rows[0].PermissionSet.Profile.Name + ' same row ' + (rows[0].Id == first) + ' active ' + rows[0].IsActive + ' revoked ' + rows[0].IsRevoked + ' modstamp ' + (rows[0].SystemModstamp != null));
u.LastName = 'Sbmoved Again';
update u;
out.add('after another update same row ' + ([SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :u.Id].Id == rows[0].Id));
Database.rollback(sp);
for (String s : out) System.debug(s);
