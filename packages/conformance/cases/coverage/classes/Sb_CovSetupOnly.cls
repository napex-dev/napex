// Coverage probe: code only @TestSetup runs (case coverage/Tst_CovSetup).
public class Sb_CovSetupOnly {
    public static void prepare() {
        insert new Account(Name = 'Sb_Cov setup');
    }
}
