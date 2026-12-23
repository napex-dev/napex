public virtual class Sb_PrivBase {
    @TestVisible private virtual String shown() { return 'base shown'; }
    private virtual String hidden() { return 'base hidden'; }
    @TestVisible private String fixed() { return 'base fixed'; }
    public String callShown() { return shown(); }
    public String callThisShown() { return this.shown(); }
    public String callHidden() { return hidden(); }
    public String callFixed() { return fixed(); }
}
