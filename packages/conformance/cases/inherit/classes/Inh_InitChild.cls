public class Inh_InitChild extends Inh_InitBase {
    String tag = 'tag';
    Integer c = Inh_Trace.t('child field');
    public Inh_InitChild() {
        Inh_Trace.t('child ctor');
    }
    public override String describe() {
        return 'child ' + tag;
    }
}
