class A {
    Integer a = t('A field');
    public A() {
        t('A()');
    }
    Integer t(String s) {
        System.debug(s);
        return 0;
    }
}
class B extends A {
    Integer b = t('B field');
    public B() {
        t('B()');
    }
}
class C extends B {
    Integer c = t('C field');
    public C() {
        t('C()');
    }
}
new C();
