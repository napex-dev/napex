Database.Batchable<SObject> a = new BatSObject();
System.debug(a != null);
Id j = Database.executeBatch(new BatSObject());
System.debug(j != null);
