// Coverage probe: the superclass of Sb_CovMembers (case coverage/Tst_CovMembers).
public virtual class Sb_CovBase {
    public Integer based = 1;

    public Sb_CovBase() {
    }

    public Sb_CovBase(Integer n) {
        based = n;
    }

    public virtual Integer overridden() {
        return based;
    }
}
