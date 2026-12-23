for (JSONToken t : JSONToken.values()) {
  System.debug(t.ordinal() + ' ' + t.name() + ' ' + t);
}
System.debug(JSONToken.valueOf('VALUE_STRING'));
System.debug(JSONToken.START_OBJECT == JSONToken.START_OBJECT);
System.debug(JSONToken.START_OBJECT == JSONToken.END_OBJECT);
try { JSONToken.valueOf('nope'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
JSONToken n = null;
System.debug(n);
System.debug(n == JSONToken.VALUE_NULL);
