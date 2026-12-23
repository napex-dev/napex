// Observations are reported through Assert.fail so the recording carries them in the method's message.
// The conformance org has one Salesforce Site, Sb_Site (org/main/default/sites): this pins its rows and the query shapes over them.
@IsTest
private class Tst_SiteRows {
    @IsTest
    static void siteRowsInATest() {
        List<String> out = new List<String>();
        out.add('domainSite ' + [SELECT COUNT() FROM DomainSite]);
        out.add('site ' + [SELECT COUNT() FROM Site]);
        out.add('domain ' + [SELECT COUNT() FROM Domain]);
        List<DomainSite> r = [SELECT PathPrefix, Domain.Domain, Site.Name, Site.Status FROM DomainSite LIMIT 1];
        out.add('first ' + (r.isEmpty() ? 'none' : r[0].Site.Name + ' ' + r[0].PathPrefix + ' ' + r[0].Domain.Domain));
        out.add('byName ' + [SELECT COUNT() FROM DomainSite WHERE Site.Name = 'NoSuchSite']);
        List<Site> sites = [SELECT Name, Status, SiteType, UrlPathPrefix FROM Site ORDER BY Name];
        List<String> names = new List<String>();
        for (Site s : sites) names.add(s.Name + '/' + s.SiteType + '/' + s.Status + '/' + s.UrlPathPrefix);
        out.add('sites ' + names);
        Assert.fail(String.join(out, ' | '));
    }
}
