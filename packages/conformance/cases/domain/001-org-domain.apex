System.Domain d = System.DomainParser.parse(Url.getOrgDomainUrl());
System.debug(d.getDomainType());
System.debug(d.getMyDomainName());
System.debug(d.getSandboxName());
