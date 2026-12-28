// The object of a DataWeave script: how it prints, equals another and is a DataWeave.Script.
DataWeaveScriptResource.sbHello script = new DataWeaveScriptResource.sbHello();
System.debug(script);
System.debug(script.toString());
System.debug(String.valueOf(new DATAWEAVESCRIPTRESOURCE.SBHELLO()));
System.debug(script == new DataWeaveScriptResource.sbHello());
Object held = script;
System.debug(held instanceof DataWeave.Script);
