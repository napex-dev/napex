@IsTest
private class Tst_CronCreatedBy {
    @IsTest
    static void createdBy() {
        Id id = System.schedule('Sb created by', '0 0 1 * * ?', new Sb_SchedHolder.Job());
        CronTrigger t = [SELECT CreatedById, CreatedBy.Name, CreatedBy.IsActive, CreatedDate, LastModifiedById, OwnerId, CronJobDetail.Name FROM CronTrigger WHERE Id = :id];
        System.assertEquals(UserInfo.getUserId(), t.CreatedById);
        System.assertEquals(UserInfo.getName(), t.CreatedBy.Name);
        System.assertEquals(true, t.CreatedBy.IsActive);
        System.assertNotEquals(null, t.CreatedDate);
        System.assertEquals(UserInfo.getUserId(), t.OwnerId, 'owner');
        System.assertEquals(UserInfo.getUserId(), t.LastModifiedById, 'modified by');
    }

    @IsTest
    static void createdByAnotherUser() {
        User u = new User(Alias = 'sbcron', Email = 'sbcron@example.com', EmailEncodingKey = 'UTF-8', LastName = 'Cron', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US',
            ProfileId = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id, TimeZoneSidKey = 'Europe/Copenhagen', Username = 'sbcron' + System.currentTimeMillis() + '@sandbar.example.com');
        System.runAs(u) {
            System.schedule('Sb created by another', '0 0 1 * * ?', new Sb_SchedHolder.Job());
        }
        CronTrigger t = [SELECT CreatedBy.LastName, OwnerId FROM CronTrigger];
        System.assertEquals('Cron', t.CreatedBy.LastName);
        System.assertEquals(u.Id, t.OwnerId, 'owner');
    }
}
