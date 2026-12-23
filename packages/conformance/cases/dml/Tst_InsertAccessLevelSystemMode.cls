@IsTest
private class Tst_InsertAccessLevelSystemMode {
    @IsTest
    static void singleAccount() {
        for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
            Database.SaveResult r = Database.insert(new Account(Name = 'single'), lvl);
            System.assert(r.isSuccess());
            System.assertNotEquals(null, r.getId());
        }
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void accountList() {
        for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
            List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = 'a'), new Account(Name = 'b') }, lvl);
            System.assertEquals(2, rs.size());
            System.assert(rs[0].isSuccess() && rs[1].isSuccess());
        }
        System.assertEquals(4, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void customObjectAndLists() {
        for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
            System.assert(Database.insert(new Sb_Parent__c(Score__c = 1), lvl).isSuccess());
            List<Database.SaveResult> rs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Score__c = 2), new Sb_Parent__c(Score__c = 3) }, lvl);
            System.assertEquals(2, rs.size());
            List<Database.SaveResult> gs = Database.insert(new List<SObject>{ new Account(Name = 'g'), new Sb_Parent__c(Score__c = 4) }, lvl);
            System.assertEquals(2, gs.size());
        }
        System.assertEquals(8, [SELECT COUNT() FROM Sb_Parent__c]);
    }

    @IsTest
    static void allOrNoneOverload() {
        for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
            for (Boolean aon : new List<Boolean>{ true, false }) {
                System.assert(Database.insert(new Account(Name = 'x'), aon, lvl).isSuccess());
                System.assert(Database.insert(new Sb_Parent__c(Score__c = 5), aon, lvl).isSuccess());
                List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = 'y'), new Account(Name = 'z') }, aon, lvl);
                System.assertEquals(2, rs.size());
                List<Database.SaveResult> cs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Score__c = 6) }, aon, lvl);
                System.assertEquals(1, cs.size());
            }
        }
        System.assertEquals(12, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void allOrNoneFalseKeepsGoodRows() {
        for (AccessLevel lvl : new List<AccessLevel>{ AccessLevel.USER_MODE, AccessLevel.SYSTEM_MODE }) {
            List<Database.SaveResult> rs = Database.insert(new List<Account>{ new Account(Name = 'ok'), new Account() }, false, lvl);
            System.assert(rs[0].isSuccess());
            System.assert(!rs[1].isSuccess());
            System.assertEquals(StatusCode.REQUIRED_FIELD_MISSING, rs[1].getErrors()[0].getStatusCode());
            try {
                Database.insert(new List<Account>{ new Account(Name = 'ok2'), new Account() }, true, lvl);
                System.assert(false, 'expected DmlException');
            } catch (DmlException e) {
                System.assert(e.getMessage().contains('REQUIRED_FIELD_MISSING'));
            }
        }
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
    }
}
