public class Animal {
    public virtual String sound() { return '...'; }
}
public class Dog extends Animal {
    public override String sound() { return 'woof'; }
    public String fetch() { return 'fetching'; }
}
public class Cat extends Animal {}
Animal a = new Dog();
Dog d = (Dog) a;
System.debug(d.fetch());
System.debug(((Dog) a).sound());
Object o = d;
System.debug(((Animal) o).sound());
Animal none = null;
Dog nd = (Dog) none;
System.debug(nd);
Animal c = new Cat();
Dog bad = (Dog) c;
System.debug('not reached');
