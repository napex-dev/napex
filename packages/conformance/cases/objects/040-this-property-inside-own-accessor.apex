public class SelfRef {
    public Integer getCalls = 0;
    public Integer p {
        get {
            getCalls++;
            if (this.p == null) { this.p = 5; }
            return this.p;
        }
        set;
    }
    public Integer q {
        get {
            getCalls++;
            if (q == null) { q = 6; }
            return q;
        }
        set;
    }
    public Integer r {
        get;
        set { this.r = value + 1; }
    }
}
SelfRef a = new SelfRef();
try { System.debug(a.p + ' ' + a.getCalls); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
SelfRef b = new SelfRef();
System.debug(b.q + ' ' + b.getCalls);
SelfRef c = new SelfRef();
try { c.r = 1; System.debug(c.r); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
