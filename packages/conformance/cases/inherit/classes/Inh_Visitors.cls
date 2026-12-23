public class Inh_Visitors {
    public class LabelVisitor implements Inh_Shape.Visitor {
        public String visit(Inh_Shape s) {
            return 'visited ' + s.kind();
        }
    }

    public static String run(Inh_Shape s) {
        Inh_Shape.Visitor v = new LabelVisitor();
        return v.visit(s);
    }
}
