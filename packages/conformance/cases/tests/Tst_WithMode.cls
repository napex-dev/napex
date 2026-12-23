@IsTest
private class Tst_WithMode {
    @IsTest static void systemModeInline() {
        insert new List<Account>{ new Account(Name = 'Wm B'), new Account(Name = 'Wm A') };
        List<Account> a = [SELECT Name FROM Account WHERE Name LIKE 'Wm %' WITH SYSTEM_MODE ORDER BY Name LIMIT 5];
        Assert.areEqual(2, a.size());
        Assert.areEqual('Wm A', a[0].Name);
        List<Account> b = [SELECT Name FROM Account WHERE Name LIKE 'Wm %' WITH SYSTEM_MODE LIMIT 1 FOR UPDATE];
        Assert.areEqual(1, b.size());
        Assert.areEqual(2, [SELECT COUNT() FROM Account WHERE Name LIKE 'Wm %' WITH SYSTEM_MODE]);
        List<AggregateResult> g = [SELECT Name, COUNT(Id) c FROM Account WHERE Name LIKE 'Wm %' WITH SYSTEM_MODE GROUP BY Name ORDER BY Name];
        Assert.areEqual(2, g.size());
    }
    @IsTest static void semiJoinWithSystemMode() {
        Account p = new Account(Name = 'Sj P');
        insert p;
        insert new List<Contact>{ new Contact(LastName = 'Sj1', AccountId = p.Id), new Contact(LastName = 'Sj2') };
        List<Account> a = [SELECT Name FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE 'Sj%') WITH SYSTEM_MODE];
        Assert.areEqual(1, a.size());
        Assert.areEqual('Sj P', a[0].Name);
        List<Account> b = [SELECT Name FROM Account WHERE Name = 'Sj P' AND Id NOT IN (SELECT AccountId FROM Contact WHERE LastName = 'Sj2') WITH SYSTEM_MODE];
        Assert.areEqual(1, b.size());
    }
    @IsTest static void dynamicSystemMode() {
        insert new Account(Name = 'Dyn S');
        Assert.areEqual(1, Database.query('SELECT Name FROM Account WHERE Name = \'Dyn S\' WITH SYSTEM_MODE').size());
        Assert.areEqual(1, Database.query('SELECT Name FROM Account WHERE Name = \'Dyn S\' WITH SYSTEM_MODE LIMIT 1').size());
        String msg;
        try {
            Database.query('SELECT Name FROM Account WHERE Name = \'Dyn S\' LIMIT 1 WITH SYSTEM_MODE');
        } catch (Exception e) {
            msg = e.getTypeName() + ' / ' + e.getMessage();
        }
        Assert.areEqual('System.QueryException / unexpected token: \'WITH\'', msg);
    }
}
