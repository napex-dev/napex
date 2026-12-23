abstract class Greeter {
    protected abstract String who();
    public String greet() {
        return 'Hello, ' + who();
    }
}
class WorldGreeter extends Greeter {
    protected override String who() {
        return 'world';
    }
}
Greeter g = new WorldGreeter();
System.debug(g.greet());
