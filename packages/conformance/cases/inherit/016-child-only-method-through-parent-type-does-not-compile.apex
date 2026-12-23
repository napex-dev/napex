class Parent {
}
class Child extends Parent {
    public Integer extra() {
        return 1;
    }
}
Parent p = new Child();
System.debug(p.extra());
