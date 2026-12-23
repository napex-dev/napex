public class Sb_OuterCalls {
    public enum Op { Sum, Max }
    public class Field {
        public Op operation = Op.Max;
        public Boolean isBased() { return isBased(operation); }
        public Integer size() { return size(2, 3); }
    }
    public static Boolean isBased(Op o) { return o == Op.Sum; }
    public static Integer size(Integer a, Integer b) { return a + b; }
    public static Boolean probe() { return new Field().isBased(); }
    public static Integer probeSize() { return new Field().size(); }
}
