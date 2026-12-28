// What getErrors() of a successful UndeleteResult, SaveResult, UpsertResult and DeleteResult is in system mode, and an UndeleteResult's JSON and text there.
@IsTest
private class Tst_UndeleteResultErrorsSystemMode {
    static List<Account> deleted() {
        List<Account> rows = new List<Account>{ new Account(Name = 'und 1'), new Account(Name = 'und 2'), new Account(Name = 'und 3') };
        insert rows;
        delete rows;
        return rows;
    }

    @IsTest
    static void undeletesRecord() {
        List<Account> rows = deleted();
        Database.UndeleteResult r0 = Database.undelete(rows[0]);
        Assert.isTrue(r0.isSuccess());
        Assert.isNull(r0.getErrors());
        Database.UndeleteResult r1 = Database.undelete(rows[1], true, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r1.isSuccess());
        Assert.isNull(r1.getErrors());
        Database.UndeleteResult r2 = Database.undelete(rows[2], false, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r2.isSuccess());
        Assert.isNull(r2.getErrors());
    }

    @IsTest
    static void undeletesId() {
        List<Account> rows = deleted();
        Database.UndeleteResult r0 = Database.undelete(rows[0].Id);
        Assert.isTrue(r0.isSuccess());
        Assert.isNull(r0.getErrors());
        Database.UndeleteResult r1 = Database.undelete(rows[1].Id, true, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r1.isSuccess());
        Assert.isNull(r1.getErrors());
        Database.UndeleteResult r2 = Database.undelete(rows[2].Id, false, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r2.isSuccess());
        Assert.isNull(r2.getErrors());
    }

    @IsTest
    static void undeletesRecords() {
        List<Account> rows = deleted();
        List<Database.UndeleteResult> r0 = Database.undelete(new List<Account>{ rows[0] });
        Assert.isTrue(r0[0].isSuccess());
        Assert.isNull(r0[0].getErrors());
        List<Database.UndeleteResult> r1 = Database.undelete(new List<Account>{ rows[1] }, true, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r1[0].isSuccess());
        Assert.isNull(r1[0].getErrors());
        List<Database.UndeleteResult> r2 = Database.undelete(new List<Account>{ rows[2] }, false, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r2[0].isSuccess());
        Assert.isNull(r2[0].getErrors());
    }

    @IsTest
    static void undeletesIds() {
        List<Account> rows = deleted();
        List<Database.UndeleteResult> r0 = Database.undelete(new List<Id>{ rows[0].Id });
        Assert.isTrue(r0[0].isSuccess());
        Assert.isNull(r0[0].getErrors());
        List<Database.UndeleteResult> r1 = Database.undelete(new List<Id>{ rows[1].Id }, true, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r1[0].isSuccess());
        Assert.isNull(r1[0].getErrors());
        List<Database.UndeleteResult> r2 = Database.undelete(new List<Id>{ rows[2].Id }, false, AccessLevel.SYSTEM_MODE);
        Assert.isTrue(r2[0].isSuccess());
        Assert.isNull(r2[0].getErrors());
    }

    @IsTest
    static void showsJsonAndText() {
        List<Account> rows = deleted();
        Database.UndeleteResult r = Database.undelete(rows[0], true, AccessLevel.SYSTEM_MODE);
        Assert.areEqual('{"id":"' + rows[0].Id + '","success":true}', JSON.serialize(r));
        Assert.areEqual('Database.UndeleteResult[getErrors=null;getId=' + rows[0].Id + ';isSuccess=true;]', String.valueOf(r));
    }

    @IsTest
    static void keepsAnEmptyListForOtherResultsAllOrNone() {
        Account one = new Account(Name = 'und one');
        Assert.areEqual(new List<Database.Error>(), Database.insert(one, true, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.update(one, true, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.upsert(one, true, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.upsert(new Account(Name = 'und up'), true, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.delete(one, true, AccessLevel.SYSTEM_MODE).getErrors());
    }

    @IsTest
    static void keepsAnEmptyListForOtherResultsPartial() {
        Account one = new Account(Name = 'und one');
        Assert.areEqual(new List<Database.Error>(), Database.insert(one, false, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.update(one, false, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.upsert(one, false, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.upsert(new Account(Name = 'und up'), false, AccessLevel.SYSTEM_MODE).getErrors());
        Assert.areEqual(new List<Database.Error>(), Database.delete(one, false, AccessLevel.SYSTEM_MODE).getErrors());
    }
}
