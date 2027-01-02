// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// Every org has one default BusinessHours row (a Case without BusinessHoursId is filled with it, in an org with Entitlement Management: the scratch org has no such field, so only the row is recorded).
List<BusinessHours> all = [SELECT Id, Name, IsActive, IsDefault, TimeZoneSidKey, MondayStartTime, MondayEndTime, SundayStartTime, SundayEndTime FROM BusinessHours WHERE IsDefault = true];
System.debug('rows ' + all.size());
BusinessHours d = all[0];
System.debug('name ' + d.Name);
System.debug('active ' + d.IsActive);
System.debug('default ' + d.IsDefault);
System.debug('zone ' + d.TimeZoneSidKey);
System.debug('monday ' + d.MondayStartTime + ' ' + d.MondayEndTime);
System.debug('sunday ' + d.SundayStartTime + ' ' + d.SundayEndTime);
System.debug('id prefix ' + String.valueOf(d.Id).left(3));
System.debug('by default ' + [SELECT COUNT() FROM BusinessHours WHERE IsDefault = true]);
