try {
  JSON.deserializeUntyped('{"a": }');
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  JSON.deserializeUntyped('');
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  JSON.deserializeUntyped(null);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
