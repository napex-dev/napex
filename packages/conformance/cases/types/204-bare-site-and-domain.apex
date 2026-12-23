// A bare Site or Domain in a declaration, next to the object by its Schema name.
List<Site> sites = [SELECT Id, Name FROM Site WHERE Name = 'NoSuchSite'];
List<Schema.Site> same = sites;
System.debug(same.size());
List<Domain> domains = [SELECT Id FROM Domain WHERE Domain = 'no.such.domain'];
List<Schema.Domain> sameDomains = domains;
System.debug(sameDomains.size());
System.debug(Site.class + ' ' + Domain.class);
