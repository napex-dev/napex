// The same as 143 with a class named like the null's type.
public class Location {}
System.Location l = null;
try { System.debug(Integer.valueOf(l)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
