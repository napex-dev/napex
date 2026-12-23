global class Sb_FxMixedAccess {
    global String shown = 'shown';
    public String notGlobal = 'not global';
    private String hidden = 'hidden';
    global String computed { get { return 'computed'; } }
    global static String sharedValue = 'static';
}
