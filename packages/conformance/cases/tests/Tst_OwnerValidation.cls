// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_OwnerValidation {
    static User inactiveUser() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Standard User'];
        User off = new User(LastName = 'Off', Alias = 'sbo1', Email = 'sbo1@example.com', Username = 'sbo1.owner@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', IsActive = false);
        insert off;
        return off;
    }

    static String tryOwner(Id owner, String label, Id offId) {
        List<String> out = new List<String>();
        Task t = new Task(Subject = 'a');
        insert t;
        t.OwnerId = owner;
        try { update t; out.add('update ok'); }
        catch (DmlException e) { out.add('update ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' ' + e.getDmlMessage(0).replace(String.valueOf(owner), '<owner>').replace(String.valueOf(owner).left(15), '<owner>')); }
        try { insert new Task(Subject = 'b', OwnerId = owner); out.add('insert ok'); }
        catch (DmlException e) { out.add('insert ' + e.getDmlStatusCode(0) + ' ' + e.getMessage().replace(String.valueOf(owner), '<owner>').replace(String.valueOf(owner).left(15), '<owner>')); }
        Database.SaveResult sr = Database.insert(new Task(Subject = 'c', OwnerId = owner), false);
        out.add('db ' + sr.isSuccess() + ' ' + (sr.isSuccess() ? '' : sr.getErrors()[0].getStatusCode() + ' ' + sr.getErrors()[0].getFields() + ' ' + sr.getErrors()[0].getMessage().replace(String.valueOf(owner), '<owner>').replace(String.valueOf(owner).left(15), '<owner>')));
        try { insert new Account(Name = 'a', OwnerId = owner); out.add('account ok'); }
        catch (DmlException e) { out.add('account ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0).replace(String.valueOf(owner), '<owner>').replace(String.valueOf(owner).left(15), '<owner>')); }
        return label + ': ' + String.join(out, ' ; ');
    }

    @IsTest
    static void inactiveOwner() {
        User off = inactiveUser();
        Assert.fail(tryOwner(off.Id, 'inactive', off.Id));
    }

    @IsTest
    static void unknownOwner() {
        Assert.fail(tryOwner(Id.valueOf('005000000000099AAA'), 'unknown', null));
    }

    @IsTest
    static void wrongPrefixOwner() {
        Account a = new Account(Name = 'not a user');
        insert a;
        Assert.fail(tryOwner(a.Id, 'account id', null));
    }
}
