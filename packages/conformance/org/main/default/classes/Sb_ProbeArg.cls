public class Sb_ProbeArg {
    @AuraEnabled public String name;
    @AuraEnabled public Integer count = 5;
    @AuraEnabled public String tag = 'initial';
    @AuraEnabled public String made;
    @AuraEnabled public String watched {
        get;
        set {
            sets = sets + 1;
            watched = value;
        }
    }
    public Integer sets = 0;
    public String hidden = 'hidden';

    public Sb_ProbeArg() {
        made = 'constructor';
        count = count + 1;
    }

    public String seen() {
        return 'name=' + name + ' count=' + count + ' tag=' + tag + ' made=' + made + ' watched=' + watched + ' sets=' + sets + ' hidden=' + hidden;
    }
}
