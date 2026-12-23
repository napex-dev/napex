@IsTest
private class Tst_ChangeEventHeader {
    @IsTest static void eventTakesAHeaderInATest() {
        EventBus.ChangeEventHeader h = new EventBus.ChangeEventHeader();
        AccountChangeEvent evt = new AccountChangeEvent(ChangeEventHeader = h);
        Assert.isNotNull(evt.ChangeEventHeader);
        Assert.areEqual(h, evt.ChangeEventHeader);
    }
    @IsTest static void eventHeaderIsAssignableInATest() {
        AccountChangeEvent evt = new AccountChangeEvent();
        Assert.isNull(evt.ChangeEventHeader);
        evt.ChangeEventHeader = new EventBus.ChangeEventHeader();
        Assert.isNotNull(evt.ChangeEventHeader);
    }
    @IsTest static void headerSerializes() {
        Assert.isNotNull(JSON.serialize(new EventBus.ChangeEventHeader()));
    }
}
