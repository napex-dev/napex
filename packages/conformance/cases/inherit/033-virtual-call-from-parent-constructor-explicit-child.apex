class Base {
    public Base() {
        System.debug('Base sees ' + describe());
    }
    public virtual String describe() {
        return 'base';
    }
}
class Sub extends Base {
    String tag = 'sub-tag';
    public Sub() {
        System.debug('Sub()');
    }
    public override String describe() {
        return 'sub with ' + tag;
    }
}
new Sub();
