// What an update of a ContentVersion may change, on the latest and on an earlier version, and what the ContentDocument takes from it.
List<String> out = new List<String>();
List<String> names = new List<String>();
for (Schema.SObjectField f : ContentVersion.SObjectType.getDescribe().fields.getMap().values()) {
    Schema.DescribeFieldResult r = f.getDescribe();
    if (r.isUpdateable()) names.add(r.getName());
}
names.sort();
for (String name : names) out.add('updateable ' + name);

ContentVersion one = new ContentVersion(Title = 'one', PathOnClient = 'one.txt', VersionData = Blob.valueOf('abc'));
insert one;
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :one.Id].ContentDocumentId;
ContentVersion two = new ContentVersion(ContentDocumentId = docId, Title = 'two', PathOnClient = 'two.pdf', VersionData = Blob.valueOf('abcdef'));
insert two;

String version(Id id) {
    ContentVersion v = [SELECT Title, Description, ReasonForChange, IsLatest, VersionNumber, ContentSize, FileType, FileExtension, PathOnClient, VersionData, FirstPublishLocationId, ContentDocumentId FROM ContentVersion WHERE Id = :id];
    return 'title=' + v.Title + ' description=' + v.Description + ' reason=' + v.ReasonForChange + ' latest=' + v.IsLatest + ' number=' + v.VersionNumber + ' size=' + v.ContentSize
        + ' type=' + v.FileType + ' ext=' + v.FileExtension + ' path=' + v.PathOnClient + ' data=' + (v.VersionData == null ? 'null' : v.VersionData.size() == 0 ? 'empty' : v.VersionData.toString());
}
ContentDocument document(Id id) {
    return [SELECT Title, Description, ContentSize, FileType, FileExtension, LatestPublishedVersionId, LastModifiedDate FROM ContentDocument WHERE Id = :id];
}
String told(ContentDocument d, ContentDocument before) {
    return 'document title=' + d.Title + ' description=' + d.Description + ' size=' + d.ContentSize + ' type=' + d.FileType + ' ext=' + d.FileExtension
        + ' latestIsTwo=' + (d.LatestPublishedVersionId == two.Id);
}
Boolean timed = false;
void pause() {
    Long waited = System.currentTimeMillis();
    while (System.currentTimeMillis() - waited < 1100) {}
}
void attempt(String label, SObject record) {
    ContentDocument before = document(docId);
    Integer statements = Limits.getDmlStatements();
    Integer rows = Limits.getDmlRows();
    try {
        Database.SaveResult r = Database.update(record, false);
        List<String> errors = new List<String>();
        for (Database.Error e : r.getErrors()) errors.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
        out.add(label + ': success=' + r.isSuccess() + ' ' + errors + ' statements=' + (Limits.getDmlStatements() - statements) + ' rows=' + (Limits.getDmlRows() - rows));
    } catch (Exception e) {
        out.add(label + ': threw ' + e.getTypeName() + ' ' + e.getMessage());
    }
    out.add(label + ': ' + told(document(docId), before));
    if (timed) out.add(label + ': document modified=' + (document(docId).LastModifiedDate > before.LastModifiedDate));
}

out.add('one ' + version(one.Id));
out.add('two ' + version(two.Id));
System.debug(String.join(out, '\n'));
out.clear();

pause();
timed = true;
ContentVersion held = [SELECT LastModifiedDate, SystemModstamp FROM ContentVersion WHERE Id = :two.Id];
attempt('title of latest', new ContentVersion(Id = two.Id, Title = 'renamed'));
out.add('two ' + version(two.Id));
ContentVersion after = [SELECT LastModifiedDate, SystemModstamp FROM ContentVersion WHERE Id = :two.Id];
out.add('version modified=' + (after.LastModifiedDate > held.LastModifiedDate) + ' modstamp=' + (after.SystemModstamp > held.SystemModstamp));
pause();
attempt('description of latest', new ContentVersion(Id = two.Id, Description = 'second'));
timed = false;
attempt('reason of latest', new ContentVersion(Id = two.Id, ReasonForChange = 'because'));
attempt('description emptied', new ContentVersion(Id = two.Id, Description = null));
attempt('nothing but the id', new ContentVersion(Id = two.Id));
attempt('same title', new ContentVersion(Id = two.Id, Title = 'renamed'));
out.add('two ' + version(two.Id));
attempt('title of earlier', new ContentVersion(Id = one.Id, Title = 'older renamed'));
attempt('description of earlier', new ContentVersion(Id = one.Id, Description = 'older'));
attempt('reason of earlier', new ContentVersion(Id = one.Id, ReasonForChange = 'older'));
attempt('nothing of earlier', new ContentVersion(Id = one.Id));
out.add('one ' + version(one.Id));
attempt('data of latest', new ContentVersion(Id = two.Id, VersionData = Blob.valueOf('changed bytes')));
out.add('two ' + version(two.Id));
attempt('data of latest emptied', new ContentVersion(Id = two.Id, VersionData = null));
out.add('two ' + version(two.Id));
attempt('data of latest to nothing', new ContentVersion(Id = two.Id, VersionData = Blob.valueOf('')));
out.add('two ' + version(two.Id));
attempt('data of earlier', new ContentVersion(Id = one.Id, VersionData = Blob.valueOf('old changed')));
out.add('one ' + version(one.Id));

ContentVersion kept = new ContentVersion(Title = 'kept', PathOnClient = 'kept.txt', VersionData = Blob.valueOf('kept'));
insert kept;
docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :kept.Id].ContentDocumentId;
kept.Title = 'kept renamed';
attempt('the inserted record again', kept);
out.add('kept ' + version(kept.Id));
ContentVersion read = [SELECT Id, Title, PathOnClient, VersionNumber, IsLatest, ContentSize, ContentDocumentId, FirstPublishLocationId FROM ContentVersion WHERE Id = :kept.Id];
read.Title = 'kept read';
attempt('a queried record again', read);
upsert new ContentVersion(Id = kept.Id, Title = 'kept upserted');
out.add('kept ' + version(kept.Id));
System.debug(String.join(out, '\n'));
ContentVersion shared = new ContentVersion(Title = 'shared', PathOnClient = 'shared.txt', VersionData = Blob.valueOf('shared'));
insert shared;
update new ContentVersion(Id = shared.Id, VersionData = Blob.valueOf('sent again'), SharingOption = 'R', SharingPrivacy = 'P', ExternalDocumentInfo1 = 'info one', ExternalDocumentInfo2 = 'info two');
ContentVersion v = [SELECT ContentDocumentId, SharingOption, SharingPrivacy, ExternalDocumentInfo1, ExternalDocumentInfo2, VersionData, ContentSize FROM ContentVersion WHERE Id = :shared.Id];
ContentDocument d = [SELECT SharingOption, SharingPrivacy FROM ContentDocument WHERE Id = :v.ContentDocumentId];
System.debug('version ' + v.SharingOption + ' ' + v.SharingPrivacy + ' ' + v.ExternalDocumentInfo1 + ' ' + v.ExternalDocumentInfo2 + ' data=' + v.VersionData.toString() + ' size=' + v.ContentSize);
System.debug('document ' + d.SharingOption + ' ' + d.SharingPrivacy);
// next transaction
ContentVersion v = [SELECT VersionData, ContentSize, Checksum FROM ContentVersion WHERE PathOnClient = 'shared.txt' ORDER BY CreatedDate DESC LIMIT 1];
System.debug('later data=' + v.VersionData.toString() + ' size=' + v.ContentSize);
for (ContentVersion made : [SELECT ContentDocumentId FROM ContentVersion WHERE PathOnClient IN ('one.txt', 'kept.txt', 'shared.txt') AND CreatedDate = TODAY AND CreatedById = :UserInfo.getUserId()]) {
    Database.delete(new ContentDocument(Id = made.ContentDocumentId), false);
}
