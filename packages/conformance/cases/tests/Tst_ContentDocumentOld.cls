// Trigger.old of the ContentDocument a version's update saves, for a document of @testSetup, across Test.startTest and in a job.
@isTest
private class Tst_ContentDocumentOld {
    @testSetup
    static void make() {
        insert new ContentVersion(Title = 'setup', PathOnClient = 'sbold.txt', VersionData = Blob.valueOf('x'));
        Sb_CdOld.retitle('in setup');
    }

    @isTest
    static void updatedInTheMethod() {
        Sb_CdOld.retitle('one');
        Sb_CdOld.retitle('two');
        System.assertEquals('', String.join(Sb_CdOld.seen, ', '));
    }

    @isTest
    static void updatedAcrossStartTest() {
        Sb_CdOld.retitle('one');
        Test.startTest();
        Sb_CdOld.retitle('two');
        Test.stopTest();
        Sb_CdOld.retitle('three');
        System.assertEquals('', String.join(Sb_CdOld.seen, ', '));
    }

    @isTest
    static void updatedInAJob() {
        Sb_CdOld.retitle('one');
        Sb_CdOld.retitle('two');
        Test.startTest();
        System.enqueueJob(new Sb_CdOld.Later());
        Test.stopTest();
        System.assertEquals('', [SELECT Name FROM Account].Name);
    }

    @isTest
    static void madeInTheMethod() {
        delete [SELECT Id FROM ContentDocument];
        insert new ContentVersion(Title = 'made', PathOnClient = 'sbold.txt', VersionData = Blob.valueOf('x'));
        Sb_CdOld.retitle('one');
        System.assertEquals('', String.join(Sb_CdOld.seen, ', '));
    }

    @isTest
    static void bytesOfASetupVersion() {
        Sb_CdOld.bytes(null);
        System.assertEquals('', String.join(Sb_CdOld.seen, ', '));
    }

    @isTest
    static void bytesAfterARollback() {
        delete [SELECT Id FROM ContentDocument];
        insert new ContentVersion(Title = 'made', PathOnClient = 'sbold.txt', VersionData = Blob.valueOf('made'));
        Savepoint point = Database.setSavepoint();
        Sb_CdOld.bytes('sent');
        Database.rollback(point);
        Sb_CdOld.bytes(null);
        System.assertEquals('', String.join(Sb_CdOld.seen, ', '));
    }
}
