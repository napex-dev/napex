class Animal {
    public virtual String speak() {
        return 'generic';
    }
    public String describe() {
        return 'I say ' + speak();
    }
}
class Dog extends Animal {
    public override String speak() {
        return 'woof';
    }
}
Animal a = new Dog();
System.debug(a.speak());
System.debug(a.describe());
System.debug(new Animal().describe());
