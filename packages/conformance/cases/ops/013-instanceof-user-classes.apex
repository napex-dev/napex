public interface Pet {}
public class Animal {}
public class Dog extends Animal implements Pet {}
public class Cat extends Animal {}
Object a = new Dog();
System.debug(a instanceof Dog);
System.debug(a instanceof Animal);
System.debug(a instanceof Cat);
System.debug(a instanceof Pet);
Object c = new Cat();
System.debug(c instanceof Pet);
Object none = null;
System.debug(none instanceof Dog);
Animal typed = new Cat();
System.debug(typed instanceof Dog);
System.debug(!(typed instanceof Dog));
