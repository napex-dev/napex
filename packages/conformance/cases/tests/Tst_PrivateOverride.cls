@IsTest
private class Tst_PrivateOverride {
    virtual class Child extends Sb_PrivBase {
        private override String shown() { return 'child shown'; }
    }

    class GrandChild extends Child {
    }

    class SameName extends Sb_PrivBase {
        private String hidden() { return 'child hidden'; }
    }

    virtual class Holder {
        private virtual String hook() { return 'holder base'; }
        public String call() { return hook(); }
    }

    class HolderChild extends Holder {
        private override String hook() { return 'holder child'; }
    }

    class NewChild extends Sb_PrivBaseNew {
        private override String shown() { return 'child shown'; }
    }

    @IsTest
    static void testVisibleOverride() {
        System.assertEquals('', new Child().callShown() + '|' + new Child().callThisShown() + '|' + new Child().callHidden());
    }

    @IsTest
    static void overrideInherited() {
        System.assertEquals('', new GrandChild().callShown());
    }

    @IsTest
    static void asBaseType() {
        Sb_PrivBase b = new Child();
        System.assertEquals('', b.callShown() + '|' + b.shown());
    }

    @IsTest
    static void sameSignatureNoKeyword() {
        System.assertEquals('', new SameName().callHidden() + '|' + new SameName().hidden());
    }

    @IsTest
    static void innerClasses() {
        System.assertEquals('', new HolderChild().call());
    }

    @IsTest
    static void currentVersionBase() {
        System.assertEquals('', new NewChild().callShown() + '|' + new NewChild().shown());
    }
}
