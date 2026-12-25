public class Sb_ProbeFields {
    @AuraEnabled public String name;
    @AuraEnabled public Integer count;
    public String unmarked;

    public String seen() {
        return 'name=' + name + ' count=' + count + ' unmarked=' + unmarked;
    }
}
