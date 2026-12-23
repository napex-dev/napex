class Base {
    public virtual Integer value() {
        return 1;
    }
}
class Sub extends Base {
    public Integer value() {
        return 2;
    }
}
System.debug(new Sub().value());
