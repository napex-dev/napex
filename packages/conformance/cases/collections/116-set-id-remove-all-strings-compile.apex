Set<Id> ids = new Set<Id>{ '001000000000001AAA' };
ids.removeAll(new Set<String>{ '001000000000001AAA' });
System.debug(ids);
