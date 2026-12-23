// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the records a ContentVersion insert creates: its ContentDocument (1, 2, 3, 5) and the ContentDocumentLink that gives the owner access (4).
// Copied from 003-plan-probe-template. ContentDocument has no validation rule, duplicate rule or flow to fail on, so the probe is what its triggers and its
// audit fields show, the DML statements, and what a refused version leaves behind. Triggers: classes/Ord_CvTrg, Ord_CdTrg, Ord_CdlTrg print while Ord_Trace.enabled.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Ord_Trace.enabled = true;
Integer s0 = Limits.getDmlStatements();
ContentVersion v = new ContentVersion(Title = 'probe', PathOnClient = 'probe.txt', VersionData = Blob.valueOf('x'));
insert v;
Ord_Trace.enabled = false;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory documentId=' + (v.ContentDocumentId != null));
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :v.Id].ContentDocumentId;
ContentDocument d = [SELECT CreatedById, CreatedDate, LastModifiedById, LastModifiedDate, SystemModstamp, OwnerId, Title FROM ContentDocument WHERE Id = :docId];
out.add('1 audit: created by me ' + (d.CreatedById == me) + ', modified by me ' + (d.LastModifiedById == me) + ', owner me ' + (d.OwnerId == me)
    + ', created=modified ' + (d.CreatedDate == d.LastModifiedDate) + ', modstamp=modified ' + (d.SystemModstamp == d.LastModifiedDate) + ', title ' + d.Title);
out.add('4 links of the document ' + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :docId]);
Integer docs = [SELECT COUNT() FROM ContentDocument];
s0 = Limits.getDmlStatements();
Ord_Trace.enabled = true;
Database.SaveResult noPath = Database.insert(new ContentVersion(Title = 'nopath', VersionData = Blob.valueOf('y')), false);
Ord_Trace.enabled = false;
out.add('2 no path: success=' + noPath.isSuccess() + ' ' + (noPath.isSuccess() ? '' : noPath.getErrors()[0].getStatusCode() + ' | ' + noPath.getErrors()[0].getMessage()) + ' statements=' + (Limits.getDmlStatements() - s0));
out.add('2 documents after refused version: ' + ([SELECT COUNT() FROM ContentDocument] - docs));
Ord_Trace.enabled = true;
List<Database.SaveResult> two = Database.insert(new List<ContentVersion>{
    new ContentVersion(Title = 'bad', VersionData = Blob.valueOf('z')),
    new ContentVersion(Title = 'good', PathOnClient = 'good.txt', VersionData = Blob.valueOf('z'))
}, false);
Ord_Trace.enabled = false;
out.add('3 partial insert: ' + two[0].isSuccess() + ' ' + two[1].isSuccess() + ', documents ' + ([SELECT COUNT() FROM ContentDocument] - docs));
Ord_Trace.enabled = true;
insert new ContentVersion(ContentDocumentId = docId, Title = 'probe 2', PathOnClient = 'probe2.txt', VersionData = Blob.valueOf('again'));
Ord_Trace.enabled = false;
out.add('5 second version: documents ' + ([SELECT COUNT() FROM ContentDocument] - docs) + ', links ' + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :docId]);
for (String s : out) System.debug(s);
