System.Domain a = System.DomainParser.parse(Url.getOrgDomainUrl());
System.Domain b = System.DomainParser.parse(Url.getOrgDomainUrl());
System.Domain c = a;
System.debug('a == b: ' + (a == b));
System.debug('a == c: ' + (a == c));
System.debug('a.equals(c): ' + a.equals(c));
System.debug('a.hashCode() == c.hashCode(): ' + (a.hashCode() == c.hashCode()));
