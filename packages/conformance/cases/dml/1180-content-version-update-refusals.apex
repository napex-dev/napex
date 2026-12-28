// The values an update of a ContentVersion is refused for: a Title taken away, fields only an insert sets, and several versions at once.
List<String> out = new List<String>();
ContentVersion one = new ContentVersion(Title = 'one', PathOnClient = 'one.txt', VersionData = Blob.valueOf('abc'));
insert one;
Id docId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :one.Id].ContentDocumentId;
ContentVersion two = new ContentVersion(ContentDocumentId = docId, Title = 'two', PathOnClient = 'two.txt', VersionData = Blob.valueOf('abcdef'));
insert two;
ContentVersion other = new ContentVersion(Title = 'other', PathOnClient = 'other.txt', VersionData = Blob.valueOf('o'));
insert other;

String told(List<Database.SaveResult> results) {
    List<String> rows = new List<String>();
    for (Database.SaveResult r : results) {
        List<String> errors = new List<String>();
        for (Database.Error e : r.getErrors()) errors.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
        rows.add(r.isSuccess() + ' ' + errors);
    }
    return String.join(rows, ' ; ');
}
String titles() {
    List<String> held = new List<String>();
    for (ContentVersion v : [SELECT Title, IsLatest, VersionNumber, PathOnClient, ContentSize, ContentDocumentId FROM ContentVersion WHERE Id IN (:one.Id, :two.Id, :other.Id) ORDER BY CreatedDate, VersionNumber, Title]) {
        held.add(v.Title + '/' + v.VersionNumber + '/' + v.IsLatest + '/' + v.PathOnClient + '/' + v.ContentSize + '/' + (v.ContentDocumentId == docId));
    }
    held.sort();
    return String.valueOf(held) + ' document=' + [SELECT Title FROM ContentDocument WHERE Id = :docId].Title;
}
void attempt(String label, ContentVersion record) {
    try {
        out.add(label + ': ' + told(Database.update(new List<ContentVersion>{ record }, false)));
    } catch (Exception e) {
        out.add(label + ': threw ' + e.getTypeName() + ' ' + e.getMessage());
    }
    out.add(label + ': ' + titles());
}
void putting(String field, Object value) {
    ContentVersion v = new ContentVersion(Id = two.Id);
    try {
        v.put(field, value);
    } catch (Exception e) {
        out.add('put ' + field + ': threw ' + e.getTypeName() + ' ' + e.getMessage());
        return;
    }
    attempt('put ' + field, v);
}

attempt('title null', new ContentVersion(Id = two.Id, Title = null));
attempt('title empty', new ContentVersion(Id = two.Id, Title = ''));
attempt('title spaces', new ContentVersion(Id = two.Id, Title = '   '));
attempt('title padded', new ContentVersion(Id = two.Id, Title = '  padded  '));
attempt('title too long', new ContentVersion(Id = two.Id, Title = 'x'.repeat(256)));
attempt('title of earlier null', new ContentVersion(Id = one.Id, Title = null));
putting('PathOnClient', 'changed.pdf');
putting('ContentDocumentId', [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :other.Id].ContentDocumentId);
putting('FirstPublishLocationId', UserInfo.getUserId());
putting('VersionNumber', '9');
putting('IsLatest', false);
putting('ContentSize', 99);
putting('FileType', 'PDF');
putting('IsMajorVersion', false);
putting('ContentLocation', 'E');
putting('Origin', 'H');
putting('ContentUrl', 'https://example.com/x');
putting('SharingOption', 'R');
putting('SharingPrivacy', 'P');
putting('TagCsv', 'alpha,beta');
putting('OwnerId', UserInfo.getUserId());
putting('ContentModifiedDate', Datetime.newInstance(2020, 1, 1));
ContentVersion kept = [SELECT SharingOption, SharingPrivacy, TagCsv, ContentUrl, OwnerId FROM ContentVersion WHERE Id = :two.Id];
out.add('two ' + kept.SharingOption + ' ' + kept.SharingPrivacy + ' ' + kept.TagCsv + ' url=' + kept.ContentUrl + ' ownedByMe=' + (kept.OwnerId == UserInfo.getUserId()));

try {
    out.add('both versions: ' + told(Database.update(new List<ContentVersion>{ new ContentVersion(Id = one.Id, Title = 'bulk one'), new ContentVersion(Id = two.Id, Title = 'bulk two'), new ContentVersion(Id = other.Id, Title = 'bulk other') }, false)));
} catch (Exception e) {
    out.add('both versions: threw ' + e.getTypeName() + ' ' + e.getMessage());
}
out.add('both versions: ' + titles());
try {
    update new ContentVersion(Id = one.Id, Title = 'thrown');
    out.add('update of earlier ok');
} catch (Exception e) {
    out.add('update of earlier: ' + e.getTypeName() + ' ' + e.getMessage().replaceAll('068[0-9A-Za-z]{15}', 'ID'));
}
delete new ContentDocument(Id = docId);
try {
    out.add('deleted: ' + told(Database.update(new List<ContentVersion>{ new ContentVersion(Id = two.Id, Title = 'gone') }, false)));
} catch (Exception e) {
    out.add('deleted: threw ' + e.getTypeName() + ' ' + e.getMessage());
}
System.debug(String.join(out, '\n'));
