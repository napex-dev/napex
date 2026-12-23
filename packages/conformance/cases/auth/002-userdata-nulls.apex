Auth.UserData d = new Auth.UserData(null, null, null, null, null, null, null, null, null, null, null);
System.debug(d.identifier);
System.debug(d.fullName);
System.debug(d.attributeMap);
d.email = 'x@example.invalid';
System.debug(d.email);
