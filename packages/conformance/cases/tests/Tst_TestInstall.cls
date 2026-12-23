@IsTest
private class Tst_TestInstall {
    private class Handler implements InstallHandler {
        public Integer runs = 0;
        public Boolean upgrade, push;
        public Version previous;
        public Id org, installer;
        public void onInstall(InstallContext ctx) {
            runs++;
            upgrade = ctx.isUpgrade();
            push = ctx.isPush();
            previous = ctx.previousVersion();
            org = ctx.organizationId();
            installer = ctx.installerId();
        }
    }

    @IsTest
    static void freshInstall() {
        Handler h = new Handler();
        Test.testInstall(h, null);
        Assert.areEqual(1, h.runs);
        Assert.areEqual(false, h.upgrade);
        Assert.areEqual(false, h.push);
        Assert.areEqual(null, h.previous);
        Assert.areEqual(UserInfo.getOrganizationId(), h.org);
        Assert.areEqual(UserInfo.getUserId(), h.installer);
    }

    @IsTest
    static void upgrade() {
        Handler h = new Handler();
        Test.testInstall(h, new Version(1, 2));
        Assert.areEqual(true, h.upgrade);
        Assert.areEqual(false, h.push);
        Assert.areEqual('1.2', String.valueOf(h.previous));
    }

    @IsTest
    static void push() {
        Handler h = new Handler();
        Test.testInstall(h, new Version(1, 2, 3), true);
        Assert.areEqual(true, h.upgrade);
        Assert.areEqual(true, h.push);
        Assert.areEqual('1.2.3', String.valueOf(h.previous));
    }
}
