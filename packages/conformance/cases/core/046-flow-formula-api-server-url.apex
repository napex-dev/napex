Flow.Interview i = Flow.Interview.createInterview('Sb_Api_Url', new Map<String, Object>());
i.start();
String dom = URL.getOrgDomainUrl().toExternalForm();
String orgId = UserInfo.getOrganizationId().left(15);
for (String name : new List<String>{ 'vEnterprise', 'vOld', 'vPartner', 'vLink' }) {
    String v = (String) i.getVariableValue(name);
    System.debug(name + ' ' + v.replace(dom, '<domain>').replace(orgId, '<org>'));
}
