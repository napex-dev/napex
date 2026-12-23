// How the error writes nested type arguments: an element of an SObject list map.
Map<Id, List<Account>> byId = new Map<Id, List<Account>>();
byId.values().stream();
