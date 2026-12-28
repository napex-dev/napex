// Changes the links and versions of a file from a class with sharing at API version 66 (case tests/Tst_FileLinks).
public with sharing class Sb_LinkOld {
    public static String attempt(Savepoint sp, String op, Id id, Id other, String value, String mode) {
        String out = 'ok';
        try {
            if (op == 'link') {
                ContentDocumentLink link = new ContentDocumentLink(ContentDocumentId = id, LinkedEntityId = other, ShareType = value, Visibility = 'AllUsers');
                if (mode == 'plain') insert link;
                else if (mode == 'user') insert as user link;
                else insert as system link;
                if (other == UserInfo.getUserId()) out += ' reads ' + [SELECT COUNT() FROM ContentDocument WHERE Id = :id WITH USER_MODE];
            } else if (op == 'version') {
                ContentVersion v = new ContentVersion(ContentDocumentId = id, Title = 'next', PathOnClient = 'next.txt', VersionData = Blob.valueOf('next'));
                if (mode == 'plain') insert v;
                else if (mode == 'user') insert as user v;
                else insert as system v;
            } else if (op == 'unlink') {
                SObject row = new ContentDocumentLink(Id = id);
                if (mode == 'plain') delete row;
                else if (mode == 'user') delete as user row;
                else delete as system row;
            } else {
                SObject row = new ContentDocumentLink(Id = id);
                row.put(op, value);
                if (mode == 'plain') update row;
                else if (mode == 'user') update as user row;
                else update as system row;
            }
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
        Database.rollback(sp);
        return out;
    }
}
