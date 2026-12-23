// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for an EmailTemplate insert. A template takes no trigger, so the probe is what the row carries (UiType, TemplateStyle, audit fields), the DML statements, and what a template refused
// in a list (an html one without a letterhead) leaves behind.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
delete [SELECT Id FROM EmailTemplate WHERE DeveloperName LIKE 'Sb_Plan_%'];
Integer s0 = Limits.getDmlStatements();
EmailTemplate t = new EmailTemplate(Name = 'Plan text', DeveloperName = 'Sb_Plan_text', TemplateType = 'text', FolderId = me, Subject = 'Hello', Body = 'Body');
insert t;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory style=' + t.TemplateStyle + ' ui=' + t.UiType);
EmailTemplate r = [SELECT TemplateStyle, UiType, IsActive, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, SystemModstamp FROM EmailTemplate WHERE Id = :t.Id];
out.add('1 row: style=' + r.TemplateStyle + ' ui=' + r.UiType + ' active=' + r.IsActive + ', created by me ' + (r.CreatedById == me) + ', modified by me ' + (r.LastModifiedById == me)
    + ', created=modified ' + (r.CreatedDate == r.LastModifiedDate) + ', modstamp=modified ' + (r.SystemModstamp == r.LastModifiedDate));
List<Database.SaveResult> two = Database.insert(new List<EmailTemplate>{
    new EmailTemplate(Name = 'Plan html', DeveloperName = 'Sb_Plan_html', TemplateType = 'html', FolderId = me, Subject = 'Hello', HtmlValue = '<p>x</p>', Body = 'x'),
    new EmailTemplate(Name = 'Plan text 2', DeveloperName = 'Sb_Plan_text2', TemplateType = 'text', FolderId = me, Subject = 'Hello', Body = 'Body') }, false);
out.add('2 a list with an html template: ' + two[0].isSuccess() + ' ' + (two[0].isSuccess() ? '' : two[0].getErrors()[0].getStatusCode() + ' | ' + two[0].getErrors()[0].getMessage()) + ' / ' + two[1].isSuccess()
    + ', templates added ' + ([SELECT COUNT() FROM EmailTemplate WHERE DeveloperName LIKE 'Sb_Plan_%'] - 1));
Database.SaveResult noName = Database.insert(new EmailTemplate(DeveloperName = 'Sb_Plan_noname', TemplateType = 'text', FolderId = me, Subject = 'Hello', Body = 'Body'), false);
out.add('3 without Name: ' + noName.isSuccess() + ' ' + (noName.isSuccess() ? '' : noName.getErrors()[0].getStatusCode() + ' | ' + noName.getErrors()[0].getMessage()));
delete [SELECT Id FROM EmailTemplate WHERE DeveloperName LIKE 'Sb_Plan_%'];
for (String s : out) System.debug(s);
