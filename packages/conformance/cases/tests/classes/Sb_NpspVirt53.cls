// A class of API 53 with a private virtual method (case tests/Tst_NpspPrivateVirtual, whose subclass has a method of the same signature).
public virtual class Sb_NpspVirt53 {
    private virtual String who() { return 'base'; }
    public String call() { return who(); }
}
