@IsTest
private class Tst_SetupRoles {
    // The describe lists UserRole.OpportunityAccessForAccountOwner as required and not defaulted; the org fills it on insert.
    @IsTest
    static void roleInsertedWithOnlyAName() {
        UserRole r = new UserRole(Name = 'Sandbar Role');
        insert r;
        System.assertEquals('00E', String.valueOf(r.Id).substring(0, 3));
        System.assertEquals('Sandbar Role', [SELECT Name FROM UserRole WHERE Id = :r.Id].Name);
    }

    @IsTest
    static void profileIsVisibleToASingleRowAssignment() {
        Profile p = [SELECT Id, Name FROM Profile WHERE Name = 'System Administrator'];
        System.assertEquals('System Administrator', p.Name);
        System.assertEquals('00e', String.valueOf(p.Id).substring(0, 3));
    }
}
