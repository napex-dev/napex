public class Sb_IncludesLists {
    void listInParens(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
    void excludesList(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c EXCLUDES (:v)]; }
    void second(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES ('Red', :v)]; }
    void arrayInParens(String[] v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:v)]; }
}
// next class
public class Sb_IncludesBare {
    void bare(List<String> v) { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES :v]; }
}
// next class
public class Sb_IncludesText {
    void text() { List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c EXCLUDES 'Red']; }
}
// next class
public class Sb_IncludesAccepted {
    void one(Id i, String s, Object o) {
        List<SObject> x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:i) AND Multi__c EXCLUDES (:s, '', ';')];
        x = [SELECT Id FROM Sb_FiltType__c WHERE Multi__c INCLUDES (:String.valueOf(o)) AND Multi__c != null];
    }
}
