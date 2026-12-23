// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the share rows of a private custom object (Sb_Private__c): the owner row its insert adds, and what an insert of a share row fills, refuses and merges.
List<String> out = new List<String>();
Sb_Private__c rec = new Sb_Private__c(Name = 'shared');
insert rec;
Group g = [SELECT Id FROM Group WHERE Type = 'Organization' LIMIT 1];
out.add('prefix ' + String.valueOf(Sb_Private__Share.SObjectType.getDescribe().getKeyPrefix() != null));
List<String> owner = new List<String>();
for (Sb_Private__Share s : [SELECT AccessLevel, RowCause, UserOrGroupId FROM Sb_Private__Share WHERE ParentId = :rec.Id]) owner.add(s.AccessLevel + '/' + s.RowCause + '/' + (s.UserOrGroupId == UserInfo.getUserId()));
out.add('owner share ' + owner);
Sb_Private__Share share = new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = g.Id, AccessLevel = 'Read');
insert share;
out.add('inserted id prefix matches ' + (String.valueOf(share.Id).left(3) == Sb_Private__Share.SObjectType.getDescribe().getKeyPrefix()) + ' rowCause ' + [SELECT RowCause FROM Sb_Private__Share WHERE Id = :share.Id].RowCause);
List<String> all = new List<String>();
for (Sb_Private__Share s : [SELECT AccessLevel, RowCause FROM Sb_Private__Share WHERE ParentId = :rec.Id ORDER BY RowCause]) all.add(s.AccessLevel + '/' + s.RowCause);
out.add('all ' + all);
share.AccessLevel = 'Edit';
update share;
out.add('updated ' + [SELECT AccessLevel FROM Sb_Private__Share WHERE Id = :share.Id].AccessLevel);
try { insert new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = g.Id, AccessLevel = 'All'); out.add('all level ok'); }
catch (DmlException e) { out.add('all level ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0)); }
try { insert new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = g.Id, AccessLevel = 'Read'); out.add('second same group ok ' + [SELECT COUNT() FROM Sb_Private__Share WHERE UserOrGroupId = :g.Id]); }
catch (DmlException e) { out.add('second same group ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0)); }
try { insert new Sb_Private__Share(ParentId = rec.Id, UserOrGroupId = UserInfo.getUserId(), AccessLevel = 'Read'); out.add('to owner ok'); }
catch (DmlException e) { out.add('to owner ' + e.getDmlType(0) + ' ' + e.getDmlMessage(0)); }
delete [SELECT Id FROM Sb_Private__Share WHERE UserOrGroupId = :g.Id];
out.add('after delete ' + [SELECT COUNT() FROM Sb_Private__Share WHERE ParentId = :rec.Id]);
for (String s : out) System.debug(s);
