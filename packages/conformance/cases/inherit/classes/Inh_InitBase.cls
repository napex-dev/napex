public virtual class Inh_InitBase {
    Integer a = Inh_Trace.t('base field');
    public Inh_InitBase() {
        Inh_Trace.t('base ctor sees ' + describe());
    }
    public virtual String describe() {
        return 'base';
    }
}
