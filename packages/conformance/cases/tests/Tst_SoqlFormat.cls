@IsTest
private class Tst_SoqlFormat {
    @IsTest
    static void formatWithAliasIsAnExtraColumn() {
        insert new Opportunity(Name = 'Sb Fmt', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 3, 4), Amount = 1234.5);
        Opportunity o = Database.query('SELECT Amount, FORMAT(Amount) Amt, FORMAT(CloseDate) Closing, Name FROM Opportunity WHERE Name = \'Sb Fmt\'');
        Assert.areEqual(1234.5, o.Amount);
        Assert.areEqual('$1,234.50', o.get('Amt'));
        Assert.areEqual('3/4/2026', o.get('Closing'));
        Assert.areEqual('Sb Fmt', o.Name);
    }

    @IsTest
    static void formatWithoutAliasKeepsTheValue() {
        insert new Opportunity(Name = 'Sb Fmt', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 3, 4), Amount = 1234.5);
        Opportunity p = [SELECT FORMAT(Amount) FROM Opportunity WHERE Name = 'Sb Fmt'];
        Assert.areEqual(1234.5, p.Amount);
        Opportunity q = [SELECT FORMAT(Amount) amt2 FROM Opportunity WHERE Name = 'Sb Fmt'];
        Assert.areEqual('$1,234.50', q.get('amt2'));
    }
}
