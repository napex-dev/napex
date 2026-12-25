// The undelete statement in user mode by a user who may not read the object, for each way the record is typed. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvUndeleteStatement {
    static String run(Integer way) {
        User u = Tst_SvUndeleteReader.reader();
        Contact c = new Contact(LastName = 'Sbus one');
        Contact d = new Contact(LastName = 'Sbus two');
        Account a = new Account(Name = 'Sbus acc');
        insert new List<SObject>{ c, d, a };
        delete new List<SObject>{ c, d, a };
        String out = 'ok';
        System.runAs(u) {
            try {
                if (way == 1) { undelete as user c; }
                if (way == 2) { SObject s = c; undelete as user s; }
                if (way == 3) { undelete as user new List<Contact>{ c, d }; }
                if (way == 4) { undelete as user a; }
                if (way == 5) { Database.undelete(new List<Contact>{ c, d }, true, AccessLevel.USER_MODE); }
            } catch (Exception e) { out = e.getTypeName() + ' ' + e.getMessage(); }
        }
        return out;
    }

    @IsTest static void typedRecord() { Assert.fail(run(1)); }
    @IsTest static void sobjectVariable() { Assert.fail(run(2)); }
    @IsTest static void typedList() { Assert.fail(run(3)); }
    @IsTest static void readableTypedRecord() { Assert.fail(run(4)); }
    @IsTest static void databaseTypedList() { Assert.fail(run(5)); }
}
