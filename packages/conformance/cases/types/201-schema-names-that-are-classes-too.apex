// The other objects that share a name with a system class: Schema.Address, Schema.Document, Schema.Domain and Schema.Site are the objects.
List<String> out = new List<String>();
Schema.Address a = new Schema.Address(City = 'Aarhus');
out.add('address ' + a.City + ' ' + a.getSObjectType());
List<Schema.Address> addresses = new List<Schema.Address>{ a };
out.add('addresses ' + addresses);
Schema.Document d = new Schema.Document(Name = 'Doc');
out.add('document ' + d.Name + ' ' + d.getSObjectType());
List<Schema.Document> documents = new List<Schema.Document>{ d };
out.add('documents ' + documents);
List<Schema.Domain> domains = [SELECT Id FROM Domain WHERE Domain = 'no.such.domain'];
out.add('domains ' + domains.size());
List<Schema.Site> sites = [SELECT Id FROM Site WHERE Name = 'NoSuchSite'];
out.add('sites ' + sites.size());
out.add('literals ' + Schema.Address.class + ' ' + Schema.Document.class + ' ' + Schema.Domain.class + ' ' + Schema.Site.class);
Object o = a;
out.add('instanceof ' + (o instanceof Schema.Address) + ' ' + (o instanceof System.Address));
for (String x : out) System.debug(x);
