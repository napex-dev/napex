// EventLogFile.LogFile is a blob the schema marks neither createable nor updateable. What put does with it, and with other fields of the object. (Assigning it directly is a compile error: Field is not writeable.)
EventLogFile e = new EventLogFile();
try {
  e.put('LogFile', Blob.valueOf('abc'));
  System.debug('put ' + e.LogFile + ' ' + (e.LogFile == Blob.valueOf('abc')));
} catch (Exception ex) {
  System.debug('put -> ' + ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  e.put('LogDate', Date.today());
  System.debug('put LogDate ok');
} catch (Exception ex) {
  System.debug('put LogDate -> ' + ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  e.put('LogFileLength', 5);
  System.debug('put LogFileLength ok');
} catch (Exception ex) {
  System.debug('put LogFileLength -> ' + ex.getTypeName() + ': ' + ex.getMessage());
}
try {
  e.put('EventType', 'Login');
  System.debug('put EventType ok');
} catch (Exception ex) {
  System.debug('put EventType -> ' + ex.getTypeName() + ': ' + ex.getMessage());
}
