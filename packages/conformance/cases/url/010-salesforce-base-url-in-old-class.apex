// SbUrlOld is deployed at apiVersion 51.0 (its -meta.xml): getSalesforceBaseUrl still compiles there, in the class and in its inner class.
String host = SbUrlOld.host();
System.debug(host != null);
System.debug(new SbUrlOld.Nested().protocol());
