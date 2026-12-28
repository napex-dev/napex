// variant: namespaced
// A script of the org namespace, named without it.
Object script = new DataWeaveScriptResource.sbNsHello();
System.debug(script instanceof DataWeave.Script);
System.debug(script);
