Id a = Id.valueOf('001000000000001');
System.debug(a);
Id b = Id.valueOf('001000000000001AAA');
System.debug(b);
System.debug(a == b);
System.debug(Id.valueOf('a01000000000042'));
try {
  Id c = Id.valueOf('nope');
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  Id c = Id.valueOf(null);
  System.debug(c);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
