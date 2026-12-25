public class Sb_ProbeBuilt {
    @AuraEnabled public String name;
    @AuraEnabled public Integer count { get; set; }
    public String built;

    public Sb_ProbeBuilt() {
        built = 'yes';
    }

    public String seen() {
        return 'name=' + name + ' count=' + count + ' built=' + built;
    }
}
