// Links a file in system mode from a class without sharing, and keeps the link (case tests/Tst_FileLinkUnseen).
public without sharing class Sb_LinkKeep {
    public static void link(Id documentId, Id entity) {
        insert as system new ContentDocumentLink(ContentDocumentId = documentId, LinkedEntityId = entity, ShareType = 'V');
    }
}
