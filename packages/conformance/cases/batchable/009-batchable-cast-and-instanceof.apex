Object o = new BatSObject();
Database.Batchable<SObject> a = (Database.Batchable<SObject>) o;
System.debug(a != null);
System.debug(o instanceof Database.Batchable<SObject>);
