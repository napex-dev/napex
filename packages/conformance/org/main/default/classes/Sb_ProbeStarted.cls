public class Sb_ProbeStarted {
    @AuraEnabled public String name = 'initial';
    @AuraEnabled public Integer count { get; set; }
    public Integer built = 1;

    public String seen() {
        return 'name=' + name + ' count=' + count + ' built=' + built;
    }
}
