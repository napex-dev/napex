// A source class named DmlException does not capture System.DmlException.
System.DmlException e = new System.DmlException('Oops');
System.debug(e.getMessage());
System.debug(e.getTypeName());
Object o = e;
System.debug(o instanceof System.DmlException);
System.debug(o instanceof DmlException);
System.DmlException c = (System.DmlException) o;
System.debug(c.getMessage());
try {
  throw new System.DmlException('thrown');
} catch (System.DmlException caught) {
  System.debug(caught.getMessage());
}
System.debug(new DmlException().tag());
