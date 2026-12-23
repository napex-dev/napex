public virtual class Sb_TestBase {
    public static Factory Test { get; private set; }
    public class Factory {
        public String name() { return 'factory'; }
    }
    static { Test = new Factory(); }
}
