public abstract class Inh_Shape implements Inh_HasArea {
    public enum Kind { ANGULAR, ROUND }

    public interface Visitor {
        String visit(Inh_Shape s);
    }

    protected String label;

    public Inh_Shape(String label) {
        this.label = label;
    }

    public abstract Kind kind();

    public abstract Decimal area();

    public virtual String describe() {
        return label + ' with area ' + area();
    }
}
