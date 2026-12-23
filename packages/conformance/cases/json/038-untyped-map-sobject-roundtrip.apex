// A record serialized, read as an untyped map, given another field and deserialized into SObject.class (the read-only field trick).
Map<String, Object> m = (Map<String, Object>) JSON.deserializeUntyped(JSON.serialize(new Organization()));
System.debug(JSON.serialize(m));
m.put('IsSandbox', true);
System.debug(JSON.serialize(m));
System.debug(new List<String>(m.keySet()));
SObject o = (SObject) JSON.deserialize(JSON.serialize(m), SObject.class);
System.debug(o.getSObjectType());
System.debug(o.get('IsSandbox'));
Map<String, Object> a = (Map<String, Object>) JSON.deserializeUntyped(JSON.serialize(new Account(Name = 'Acme')));
a.put('AnnualRevenue', 5);
a.put('Zeta', 1);
a.put('Aaa', 2);
System.debug(JSON.serialize(a));
System.debug(new List<String>(a.keySet()));
Map<String, Object> b = new Map<String, Object>{ 'Name' => 'x', 'attributes' => new Map<String, Object>{ 'type' => 'Account' }, 'AnnualRevenue' => 3 };
System.debug(JSON.serialize(b));
try {
  SObject c = (SObject) JSON.deserialize(JSON.serialize(b), SObject.class);
  System.debug(c.getSObjectType());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Map<String, Object> d = new Map<String, Object>{ 'AnnualRevenue' => 3, 'Name' => 'x' };
try {
  SObject c = (SObject) JSON.deserialize(JSON.serialize(d), SObject.class);
  System.debug(c.getSObjectType());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
