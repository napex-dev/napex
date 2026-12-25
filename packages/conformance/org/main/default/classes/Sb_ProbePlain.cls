public class Sb_ProbePlain {
    @AuraEnabled public String name;
    @AuraEnabled public Integer count;
    @AuraEnabled public String kept { get; set; }

    public String seen() {
        return 'name=' + name + ' count=' + count + ' kept=' + kept;
    }
}
