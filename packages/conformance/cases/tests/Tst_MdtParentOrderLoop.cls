// ORDER BY a field of the parent of a custom metadata type, where Database.query stands in a SOQL for loop or beside one (spec #418).
@IsTest
private class Tst_MdtParentOrderLoop {
    static final String Q = 'SELECT DeveloperName FROM Sb_NpspItem__mdt ORDER BY Group__r.DeveloperName';

    @IsTest
    static void recordLoop() {
        try {
            Integer n = 0;
            for (SObject r : Database.query(Q)) n++;
            System.assert(false, 'R: ran ' + n);
        } catch (Exception e) {
            System.assert(false, 'R: caught ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void listLoop() {
        try {
            Integer n = 0;
            for (List<SObject> rs : Database.query(Q)) n += rs.size();
            System.assert(false, 'R: ran ' + n);
        } catch (Exception e) {
            System.assert(false, 'R: caught ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void listValue() {
        try {
            List<SObject> rows = Database.query(Q);
            System.assert(false, 'R: ran ' + rows.size());
        } catch (Exception e) {
            System.assert(false, 'R: caught ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
