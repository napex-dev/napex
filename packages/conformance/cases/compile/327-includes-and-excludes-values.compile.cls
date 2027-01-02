public class Sb_IncludesValues {
    void listInParens(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
    void listAndText(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v, 'Red')]; }
    void setInParens(Set<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (:v)]; }
    void id(Id v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
    void integer(Integer v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
    void anyObject(Object v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
    void nullInList() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (null)]; }
    void emptyText() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES ('')]; }
    void separator() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (';')]; }
    void number() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (1)]; }
    void flag() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (true)]; }
    void day() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (TODAY)]; }
    void mixed() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES ('Red', 1)]; }
}
