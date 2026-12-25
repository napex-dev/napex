// an aggregate query of UserRecordAccess with a field not grouped and no filter: which refusal comes first.
try {
    Database.query('SELECT RecordId, COUNT(Id) FROM UserRecordAccess');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
}
System.debug('after');
