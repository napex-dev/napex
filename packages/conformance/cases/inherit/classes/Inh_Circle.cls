public class Inh_Circle extends Inh_Shape {
    Decimal r;

    public Inh_Circle(Decimal r) {
        super('circle');
        this.r = r;
    }

    public override Decimal area() {
        return 3 * r * r;
    }

    public override Inh_Shape.Kind kind() {
        return Kind.ROUND;
    }

    public override String describe() {
        return 'round ' + super.describe();
    }
}
