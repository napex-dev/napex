class Base {
    protected Integer n;
    public Base(Integer n) {
        this.n = n;
    }
}
class Sub extends Base {
    public Sub() {
        this(7);
    }
    public Sub(Integer n) {
        super(n * 2);
    }
    public Integer get() {
        return n;
    }
}
System.debug(new Sub().get());
System.debug(new Sub(1).get());
