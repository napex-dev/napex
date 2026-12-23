@IsTest
private class Tst_DoubleFormat {
    @IsTest
    static void groupsThousandsAndKeepsThreeDecimals() {
        Assert.areEqual('0', (0.0).format());
        Assert.areEqual('1', (1.0).format());
        Assert.areEqual('1,234.5', (1234.5).format());
        Assert.areEqual('-1,234.568', (-1234.5678).format());
        Assert.areEqual('1,234,567.891', (1234567.891).format());
        Assert.areEqual('0', (0.0001).format());
        Assert.areEqual('0', (0.00001).format());
        Assert.areEqual('123,456,789,012', (123456789012.0).format());
        Assert.areEqual('100,000,000,000,000,000,000', Double.valueOf('1.0E20').format());
        Assert.areEqual('0', Double.valueOf('1.5E-7').format());
        Assert.areEqual('3.142', (3.14159265358979).format());
        Assert.areEqual('9.999', (9.999).format());
        Assert.areEqual('1,000', (1000.0).format());
        Assert.areEqual('-0.5', (-0.5).format());
    }
}
