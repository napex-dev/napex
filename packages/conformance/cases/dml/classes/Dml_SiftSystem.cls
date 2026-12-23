// An update in system mode without sharing, which anonymous Apex cannot ask for (cases/dml/543).
public without sharing class Dml_SiftSystem {
    public static String rename(Id rowId) {
        try {
            update as system new Sb_Sift__c(Id = rowId, Name = 'sys');
            return 'saved';
        } catch (DmlException e) {
            return String.valueOf(e.getDmlType(0));
        }
    }
}
