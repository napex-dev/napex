class Parent {
    Integer p = trace('parent field');
    public Parent() {
        System.debug('Parent()');
    }
    public Parent(String tag) {
        System.debug('Parent(' + tag + ')');
    }
    Integer trace(String s) {
        System.debug(s);
        return 1;
    }
}
class Child extends Parent {
    Integer c = mark('child field');
    public Child() {
        System.debug('Child()');
    }
    public Child(String tag) {
        super(tag);
        System.debug('Child(' + tag + ')');
    }
    Integer mark(String s) {
        System.debug(s);
        return 2;
    }
}
new Child();
new Child('x');
