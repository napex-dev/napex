// a grouped query of UserRecordAccess that would otherwise be valid: it is refused as an aggregate query.
try {
    Database.query('SELECT RecordId FROM UserRecordAccess WHERE UserId = \'' + UserInfo.getUserId() + '\' AND RecordId = \'' + UserInfo.getUserId() + '\' GROUP BY RecordId');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
}
