class Base {
    public virtual String name() {
        return 'Base';
    }
}
class Derived extends Base {
    public override String name() {
        return super.name() + '>Derived';
    }
}
System.debug(new Derived().name());
