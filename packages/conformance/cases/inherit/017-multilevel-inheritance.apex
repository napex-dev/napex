class A {
    public virtual String who() {
        return 'A';
    }
}
class B extends A {
    public virtual override String who() {
        return 'B:' + super.who();
    }
}
class C extends B {
    public override String who() {
        return 'C:' + super.who();
    }
}
A x = new C();
System.debug(x.who());
