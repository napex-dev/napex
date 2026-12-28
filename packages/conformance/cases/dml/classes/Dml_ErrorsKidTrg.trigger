trigger Dml_ErrorsKidTrg on ContentDocumentLink (before insert) {
    if (Dml_Errors.children != true) return;
    for (ContentDocumentLink link : Trigger.new) {
        link.addError('k9 record');
        link.ShareType.addError('k1 share type');
    }
}
