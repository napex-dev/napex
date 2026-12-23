// Blob.toPdf inside a test: it makes the file, also after a save, and it is no callout.
@IsTest
private class Tst_BlobToPdf {
  @IsTest static void makesTheFile() {
    Assert.areEqual(956, Blob.toPdf('<p>Hello</p>').size());
  }

  @IsTest static void worksAfterASave() {
    insert new Account(Name = 'Sb pdf');
    Assert.areEqual(956, Blob.toPdf('<p>Hello</p>').size());
    Assert.areEqual(0, Limits.getCallouts());
  }

  @IsTest static void isSavedAsAFile() {
    ContentVersion v = new ContentVersion(Title = 'Sb pdf', PathOnClient = 'sb.pdf', VersionData = Blob.toPdf('<p>Hello</p>'));
    insert v;
    v = [SELECT ContentSize, FileType, VersionData FROM ContentVersion WHERE Id = :v.Id];
    Assert.areEqual(956, v.ContentSize);
    Assert.areEqual('PDF', v.FileType);
    Assert.areEqual(956, v.VersionData.size());
  }
}
