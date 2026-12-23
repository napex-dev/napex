class Base {
    public virtual Integer value(String s, Integer n) {
        return 1;
    }
}
class Sub extends Base {
    public Integer value(String s, Integer n) {
        return 2;
    }
}
System.debug(new Sub().value('a', 1));
