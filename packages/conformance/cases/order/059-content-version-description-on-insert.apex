// The Description and sharing fields a new version's insert gives its ContentDocument, what the next version inherits, and what the document's triggers see of them.
ContentVersion add(Id documentId, String title, String description, Boolean given) {
    ContentVersion v = new ContentVersion(Title = title, PathOnClient = 'd.txt', VersionData = Blob.valueOf(title), ContentDocumentId = documentId);
    if (given) v.Description = description;
    insert v;
    return v;
}
void show(String label, ContentVersion added) {
    ContentVersion v = [SELECT ContentDocumentId, Title, Description, SharingOption, SharingPrivacy FROM ContentVersion WHERE Id = :added.Id];
    ContentDocument d = [SELECT Title, Description, SharingOption, SharingPrivacy FROM ContentDocument WHERE Id = :v.ContentDocumentId];
    System.debug(label + ' version ' + v.Description + ' ' + v.SharingOption + ' ' + v.SharingPrivacy);
    System.debug(label + ' document ' + d.Description + ' ' + d.SharingOption + ' ' + d.SharingPrivacy);
    System.debug(label + ' inserted record ' + added.Description + ' ' + added.SharingPrivacy);
}
Ord_OldTrace.enabled = true;
System.debug('-- first, with a description');
ContentVersion first = add(null, 'a', 'one', true);
Id doc = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :first.Id].ContentDocumentId;
show('1', first);
System.debug('-- second, with none');
Ord_OldTrace.versions.put(first.Id, 'a1');
show('2', add(doc, 'b', null, false));
System.debug('-- third, with its own');
show('3', add(doc, 'c', 'three', true));
System.debug('-- fourth, with null');
show('4', add(doc, 'd', null, true));
System.debug('-- fifth, with none');
show('5', add(doc, 'e', null, false));
System.debug('-- sixth, with an empty string');
show('6', add(doc, 'f', '', true));
System.debug('-- the document updated, then a version');
update new ContentDocument(Id = doc, Description = 'set on the document');
show('7', add(doc, 'g', null, false));
System.debug('-- a version updated, then a version');
ContentVersion latest = add(doc, 'h', null, false);
update new ContentVersion(Id = latest.Id, Description = 'set on a version');
show('8', add(doc, 'i', null, false));
System.debug('-- sharing privacy');
ContentVersion p = new ContentVersion(Title = 'p', PathOnClient = 'p.txt', VersionData = Blob.valueOf('p'), SharingPrivacy = 'P');
insert p;
show('9', p);
Id privateDoc = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :p.Id].ContentDocumentId;
show('10', add(privateDoc, 'q', null, false));
System.debug('-- sharing option');
ContentVersion o = new ContentVersion(Title = 'r', PathOnClient = 'r.txt', VersionData = Blob.valueOf('r'), SharingOption = 'R');
insert o;
show('12', o);
Id restrictedDoc = [SELECT ContentDocumentId FROM ContentVersion WHERE Id = :o.Id].ContentDocumentId;
show('13', add(restrictedDoc, 's', null, false));
System.debug('-- a later transaction follows');
// next transaction
Ord_OldTrace.enabled = true;
ContentVersion held = [SELECT ContentDocumentId FROM ContentVersion WHERE Title = 'i' AND IsLatest = true LIMIT 1];
ContentVersion v = new ContentVersion(Title = 'j', PathOnClient = 'd.txt', VersionData = Blob.valueOf('j'), ContentDocumentId = held.ContentDocumentId);
insert v;
ContentVersion got = [SELECT Description FROM ContentVersion WHERE Id = :v.Id];
System.debug('11 version ' + got.Description + ' document ' + [SELECT Description FROM ContentDocument WHERE Id = :held.ContentDocumentId].Description);
