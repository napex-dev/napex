// Reads, renames and deletes a file from a class with sharing at API version 66, whose statements with no mode run in system mode (case tests/Tst_FileAccess).
public with sharing class Sb_FileOld {
    public static String read(Id v, Id d) {
        return 'plain ' + [SELECT COUNT() FROM ContentVersion WHERE Id = :v] + [SELECT COUNT() FROM ContentDocument WHERE Id = :d] + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :d]
            + ' user ' + [SELECT COUNT() FROM ContentVersion WHERE Id = :v WITH USER_MODE] + [SELECT COUNT() FROM ContentDocument WHERE Id = :d WITH USER_MODE] + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :d WITH USER_MODE]
            + ' system ' + [SELECT COUNT() FROM ContentVersion WHERE Id = :v WITH SYSTEM_MODE] + [SELECT COUNT() FROM ContentDocument WHERE Id = :d WITH SYSTEM_MODE] + [SELECT COUNT() FROM ContentDocumentLink WHERE ContentDocumentId = :d WITH SYSTEM_MODE];
    }
    public static String erase(Id id, String mode) {
        Savepoint sp = Database.setSavepoint();
        String out = 'ok';
        try {
            SObject row = id.getSObjectType().newSObject(id);
            if (mode == 'plain') delete row;
            else if (mode == 'user') delete as user row;
            else delete as system row;
        } catch (Exception e) {
            out = e.getTypeName() + ' ' + e.getMessage();
        }
        Database.rollback(sp);
        return out;
    }
    public static String rename(Id id, String mode) {
        Savepoint sp = Database.setSavepoint();
        String out = 'ok';
        try {
            SObject row = id.getSObjectType().newSObject(id);
            row.put('Title', 'renamed');
            if (mode == 'plain') update row;
            else if (mode == 'user') update as user row;
            else update as system row;
        } catch (Exception e) {
            out = e.getTypeName() + ' ' + e.getMessage();
        }
        Database.rollback(sp);
        return out;
    }
}
