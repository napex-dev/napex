// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// What Trigger.old of a ContentDocument holds when a version's insert or update saves it: after the document was made, queried, saved, refused or rolled back in the transaction.
void make(String name) {
    ContentVersion v = new ContentVersion(Title = 'old ' + name + '1', PathOnClient = name + '.txt', VersionData = Blob.valueOf('x'));
    insert v;
}
for (String name : new List<String>{ 'B', 'C', 'D', 'E', 'F', 'G', 'H' }) make(name);

Ord_OldTrace.enabled = true;
System.debug('-- A: made in this transaction');
ContentVersion a = new ContentVersion(Title = 'old A1', PathOnClient = 'A.txt', VersionData = Blob.valueOf('x'));
insert a;
Id docA = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :a.Id].ContentDocumentId;
System.debug('-- A: second version');
ContentVersion a2 = new ContentVersion(ContentDocumentId = docA, Title = 'old A2', PathOnClient = 'A.pdf', VersionData = Blob.valueOf('xx'));
insert a2;
System.debug('-- A: update');
update new ContentVersion(Id = a2.Id, Title = 'old A3', Description = 'told');
System.debug('-- A: third version');
insert new ContentVersion(ContentDocumentId = docA, Title = 'old A4', PathOnClient = 'A.csv', VersionData = Blob.valueOf('xxxx'));
// next transaction
Id docOf(String name) {
    return [SELECT ContentDocumentId FROM ContentVersion WHERE Title LIKE :('old ' + name + '%') AND IsLatest = true ORDER BY CreatedDate DESC LIMIT 1].ContentDocumentId;
}
Id latestOf(Id documentId, String label) {
    Id id = [SELECT Id FROM ContentVersion WHERE ContentDocumentId = :documentId AND IsLatest = true].Id;
    Ord_OldTrace.versions.put(id, label);
    return id;
}
Id versionAdded(Id documentId, String title, String path, String body) {
    ContentVersion v = new ContentVersion(ContentDocumentId = documentId, Title = title, PathOnClient = path, VersionData = Blob.valueOf(body));
    insert v;
    Ord_OldTrace.versions.put(v.Id, title);
    return v.Id;
}
Map<String, Id> docs = new Map<String, Id>();
Map<String, Id> firsts = new Map<String, Id>();
for (String name : new List<String>{ 'B', 'C', 'D', 'E', 'F', 'G', 'H' }) {
    docs.put(name, docOf(name));
    firsts.put(name, latestOf(docs.get(name), name + '1'));
}
Ord_OldTrace.enabled = true;

System.debug('-- B: first save is a new version');
Id b2 = versionAdded(docs.get('B'), 'old B2', 'B.pdf', 'xx');
System.debug('-- B: then another version');
Id b3 = versionAdded(docs.get('B'), 'old B3', 'B.csv', 'xxx');
System.debug('-- B: then an update');
update new ContentVersion(Id = b3, Title = 'old B4', Description = 'told');

System.debug('-- C: queried, then updated');
ContentDocument c = [SELECT Title, Description, ContentSize FROM ContentDocument WHERE Id = :docs.get('C')];
update new ContentVersion(Id = firsts.get('C'), Title = 'old C2', Description = 'told');
System.debug('-- C: updated again');
update new ContentVersion(Id = firsts.get('C'), Title = 'old C3');

System.debug('-- D: the document updated itself first');
update new ContentDocument(Id = docs.get('D'), Title = 'old D2');
System.debug('-- D: the document again');
update new ContentDocument(Id = docs.get('D'), Title = 'old D3', Description = 'told');
System.debug('-- D: then its version');
update new ContentVersion(Id = firsts.get('D'), Title = 'old D4', Description = 'told again');
System.debug('-- D: then the document');
update new ContentDocument(Id = docs.get('D'), Title = 'old D5');

System.debug('-- E: the version, then the document');
update new ContentVersion(Id = firsts.get('E'), Title = 'old E2', Description = 'told');
update new ContentDocument(Id = docs.get('E'), Title = 'old E3');
System.debug('-- E: then a new version');
versionAdded(docs.get('E'), 'old E4', 'E.pdf', 'xx');

System.debug('-- F: updated and rolled back');
Savepoint point = Database.setSavepoint();
update new ContentVersion(Id = firsts.get('F'), Title = 'old F2', Description = 'told');
Database.rollback(point);
System.debug('-- F: updated after the rollback');
update new ContentVersion(Id = firsts.get('F'), Title = 'old F3');
System.debug('-- F: and again');
update new ContentVersion(Id = firsts.get('F'), Title = 'old F4');

System.debug('-- G: refused by the document');
Ord_OldTrace.refuse = true;
Database.update(new ContentVersion(Id = firsts.get('G'), Title = 'old G2', Description = 'told'), false);
Ord_OldTrace.refuse = false;
System.debug('-- G: updated after the refusal');
update new ContentVersion(Id = firsts.get('G'), Title = 'old G3');
System.debug('-- G: and again');
update new ContentVersion(Id = firsts.get('G'), Title = 'old G4');

System.debug('-- H: only the description, twice');
update new ContentVersion(Id = firsts.get('H'), Description = 'first');
update new ContentVersion(Id = firsts.get('H'), Description = 'second');
// next transaction
Ord_OldTrace.enabled = true;
for (String name : new List<String>{ 'A', 'B' }) {
    ContentVersion v = [SELECT Id, ContentDocumentId FROM ContentVersion WHERE Title LIKE :('old ' + name + '%') AND IsLatest = true ORDER BY CreatedDate DESC LIMIT 1];
    Ord_OldTrace.versions.put(v.Id, name + ' latest');
    System.debug('-- ' + name + ': updated in a later transaction');
    update new ContentVersion(Id = v.Id, Title = 'old ' + name + '9');
    System.debug('-- ' + name + ': and again');
    update new ContentVersion(Id = v.Id, Title = 'old ' + name + '10');
}
// next transaction
for (String name : new List<String>{ 'K', 'L', 'M', 'N', 'O', 'P' }) {
    insert new ContentVersion(Title = 'old ' + name + '1', PathOnClient = name + '.txt', VersionData = Blob.valueOf('x'));
}
Ord_OldTrace.enabled = true;
System.debug('-- R: a document made with a description, then updated');
ContentVersion r = new ContentVersion(Title = 'old R1', PathOnClient = 'R.txt', VersionData = Blob.valueOf('x'));
insert r;
update new ContentVersion(Id = r.Id, Title = 'old R2', Description = 'told');
// next transaction
Id versionOf(String name) {
    ContentVersion v = [SELECT Id FROM ContentVersion WHERE Title LIKE :('old ' + name + '%') AND IsLatest = true ORDER BY CreatedDate DESC LIMIT 1];
    Ord_OldTrace.versions.put(v.Id, name + '1');
    return v.Id;
}
Map<String, Id> ids = new Map<String, Id>();
for (String name : new List<String>{ 'K', 'L', 'M', 'N', 'O', 'P' }) ids.put(name, versionOf(name));
void retitle(String name, String title) {
    System.debug('-- ' + title);
    Database.update(new ContentVersion(Id = ids.get(name), Title = 'old ' + title), false);
}
Ord_OldTrace.enabled = true;
System.debug('-- K: saved before a savepoint that is rolled back');
retitle('K', 'K2');
Savepoint point = Database.setSavepoint();
retitle('K', 'K3');
Database.rollback(point);
retitle('K', 'K4');

System.debug('-- L: refused after it was saved');
retitle('L', 'L2');
Ord_OldTrace.refuse = true;
retitle('L', 'L3');
Ord_OldTrace.refuse = false;
retitle('L', 'L4');

System.debug('-- M: another document refused and another savepoint rolled back in between');
retitle('M', 'M2');
Ord_OldTrace.refuse = true;
retitle('N', 'N2');
Ord_OldTrace.refuse = false;
retitle('M', 'M3');
point = Database.setSavepoint();
retitle('N', 'N3');
Database.rollback(point);
retitle('M', 'M4');

System.debug('-- O: a savepoint taken and not rolled back');
point = Database.setSavepoint();
retitle('O', 'O2');
retitle('O', 'O3');

System.debug('-- P: the sharing fields');
Database.update(new ContentVersion(Id = ids.get('P'), Title = 'old P2', SharingPrivacy = 'P'), false);
Database.update(new ContentVersion(Id = ids.get('P'), Title = 'old P3', SharingPrivacy = 'N'), false);
// next transaction
for (ContentVersion v : [SELECT ContentDocumentId FROM ContentVersion WHERE Title LIKE 'old %' AND IsLatest = true AND CreatedById = :UserInfo.getUserId()]) Database.delete(new ContentDocument(Id = v.ContentDocumentId), false);
