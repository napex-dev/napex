// Coverage probe: a class that is only fields, never made an instance of (case coverage/Tst_CovMembers).
public class Sb_CovFields {
    public static Integer total = 1;
    public Integer part = 2;
    public String label { get; set; }

    public static Integer read() {
        return total;
    }
}
