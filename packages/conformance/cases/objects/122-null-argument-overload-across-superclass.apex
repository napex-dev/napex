SbOvChild c = new SbOvChild();
List<SObject> none = null;
Map<Id, SObject> noneMap = null;
System.debug(c.run(none));
System.debug(c.runMap(noneMap));
