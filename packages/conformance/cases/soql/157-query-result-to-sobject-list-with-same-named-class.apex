insert new Contact(LastName = 'c1');
List<SObject> sobs = [SELECT Id, LastName FROM Contact];
System.debug(sobs.size());
List<Sb_SoqlProxyHolder.Contact> proxies = (List<Sb_SoqlProxyHolder.Contact>) JSON.deserialize(JSON.serialize(sobs), List<Sb_SoqlProxyHolder.Contact>.class);
System.debug(proxies.size());
System.debug(proxies[0].LastName);
