// Source classes named Type and JSON do not capture System.Type and System.JSON.
System.Type t = Integer.class;
System.debug(t.getName());
System.debug(System.Type.forName('String').getName());
Object v = System.JSON.deserialize('42', System.Type.forName('Integer'));
System.debug(v);
System.debug(System.JSON.serialize(new List<Integer>{ 1, 2 }));
System.debug(Type.tag());
System.debug(JSON.tag());
