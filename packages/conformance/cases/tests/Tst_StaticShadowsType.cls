@IsTest
private class Tst_StaticShadowsType {
    public interface Maker { String make(String s); }
    public class Impl implements Maker {
        public String make(String s) { return 'made ' + s; }
        public String fromInstance(String s) { return 'inst ' + s; }
    }
    public static Impl Maker = new Impl();

    @IsTest static void staticPropertyWinsOverInnerTypeOfTheSameName() {
        Assert.areEqual('made a', Tst_StaticShadowsType.Maker.make('a'));
        Assert.areEqual('inst b', Tst_StaticShadowsType.Maker.fromInstance('b'));
        Assert.areEqual('made c', Maker.make('c'));
    }
    @IsTest static void innerTypeStillUsableAsType() {
        Tst_StaticShadowsType.Maker m = new Impl();
        Assert.areEqual('made d', m.make('d'));
    }
}
