// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for an update of a ContentVersion: the order of its triggers and those of its ContentDocument, and what a refusal of either leaves.
List<String> out = new List<String>();
ContentVersion one = new ContentVersion(Title = 'one', PathOnClient = 'one.txt', VersionData = Blob.valueOf('abc'));
insert one;
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :one.Id].ContentDocumentId;
ContentVersion two = new ContentVersion(ContentDocumentId = docId, Title = 'two', PathOnClient = 'two.txt', VersionData = Blob.valueOf('abcdef'));
insert two;

void attempt(Id id, ContentVersion record) {
    System.debug('-- ' + record.Title + ' ' + record.Description);
    Ord_Trace.enabled = true;
    Ord_UpdTrace.enabled = true;
    Database.SaveResult r = Database.update(record, false);
    Ord_Trace.enabled = false;
    Ord_UpdTrace.enabled = false;
    List<String> errors = new List<String>();
    for (Database.Error e : r.getErrors()) errors.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    System.debug('success=' + r.isSuccess() + ' ' + errors + ' version=' + [SELECT Title FROM ContentVersion WHERE Id = :id].Title + ' document=' + [SELECT Title FROM ContentDocument WHERE Id = :docId].Title);
}

attempt(two.Id, new ContentVersion(Id = two.Id, Title = 'renamed'));
attempt(two.Id, new ContentVersion(Id = two.Id, Description = 'described'));
attempt(two.Id, new ContentVersion(Id = two.Id));
attempt(two.Id, new ContentVersion(Id = two.Id, Title = 'change me'));
attempt(two.Id, new ContentVersion(Id = two.Id, Title = 'refuse before'));
attempt(two.Id, new ContentVersion(Id = two.Id, Title = 'refuse after'));
attempt(two.Id, new ContentVersion(Id = two.Id, Title = 'refuse document'));
attempt(one.Id, new ContentVersion(Id = one.Id, Title = 'earlier'));
attempt(two.Id, new ContentVersion(Id = two.Id, VersionData = Blob.valueOf('other bytes')));
attempt(two.Id, new ContentVersion(Id = two.Id, Title = null, Description = 'no title'));
attempt(one.Id, new ContentVersion(Id = one.Id, Title = 'refuse before'));
attempt(one.Id, new ContentVersion(Id = one.Id, Title = null, Description = 'no title'));
attempt(two.Id, new ContentVersion(Id = two.Id, ContentUrl = 'https://example.com/x'));
attempt(one.Id, new ContentVersion(Id = one.Id, ContentUrl = 'https://example.com/x'));
attempt(two.Id, new ContentVersion(Id = two.Id, Description = 'query me', VersionData = Blob.valueOf('queried bytes')));
// next transaction
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE PathOnClient = 'two.txt' AND IsLatest = true ORDER BY CreatedDate DESC LIMIT 1].ContentDocumentId;
ContentVersion latest = [SELECT Id FROM ContentVersion WHERE ContentDocumentId = :docId AND IsLatest = true];
Ord_Trace.enabled = true;
Ord_UpdTrace.enabled = true;
update new ContentVersion(Id = latest.Id, Title = 'later');
update new ContentVersion(Id = latest.Id, Title = 'later still');
insert new ContentVersion(ContentDocumentId = docId, Title = 'three', Description = 'query me', PathOnClient = 'three.txt', VersionData = Blob.valueOf('three'));
update new ContentVersion(Id = [SELECT Id FROM ContentVersion WHERE ContentDocumentId = :docId AND IsLatest = true].Id, Title = 'three renamed');
Ord_Trace.enabled = false;
Ord_UpdTrace.enabled = false;
System.debug('document=' + [SELECT Title FROM ContentDocument WHERE Id = :docId].Title);
delete new ContentDocument(Id = docId);
