// ORDER BY a field of the parent of a custom metadata type: the org refuses it past any catch clause.
@IsTest
private class Tst_NpspMdtParentOrder {
    @IsTest
    static void orderByParentField() {
        try {
            System.assert(false, 'R: ' + Database.query('SELECT DeveloperName FROM Sb_NpspItem__mdt ORDER BY Group__r.DeveloperName').size());
        } catch (QueryException e) {
            System.assert(false, 'R: caught ' + e.getMessage());
        }
    }

    @IsTest
    static void orderByParentLookup() {
        System.assert(false, 'R: ' + Database.query('SELECT DeveloperName FROM Sb_NpspItem__mdt ORDER BY Group__c').size());
    }

    @IsTest
    static void staticOrderByParentField() {
        System.assert(false, 'R: ' + [SELECT DeveloperName FROM Sb_NpspItem__mdt ORDER BY Group__r.DeveloperName, DeveloperName].size());
    }
}
