// A second member status with a label its campaign already has: against a stored one, twice in one call, in another case, and the same label in another campaign.
Campaign c = new Campaign(Name = 'Sb twice');
insert c;
Campaign other = new Campaign(Name = 'Sb twice other');
insert other;
List<CampaignMemberStatus> rows = new List<CampaignMemberStatus>{
    new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sent', SortOrder = 4),
    new CampaignMemberStatus(CampaignId = c.Id, Label = 'sent', SortOrder = 5),
    new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb New', SortOrder = 6),
    new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb New', SortOrder = 7),
    new CampaignMemberStatus(CampaignId = c.Id, Label = 'sb new', SortOrder = 8),
    new CampaignMemberStatus(CampaignId = other.Id, Label = 'Sb New', SortOrder = 6)
};
List<Database.SaveResult> results = Database.insert(rows, false);
for (Integer i = 0; i < results.size(); i++) {
    Database.SaveResult r = results[i];
    System.debug(r.isSuccess() ? 'saved, same id as the third ' + (r.getId() == results[2].getId()) + ', in memory ' + (rows[i].Id == r.getId())
        : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields());
}
for (CampaignMemberStatus s : [SELECT Label, SortOrder FROM CampaignMemberStatus WHERE CampaignId = :c.Id ORDER BY SortOrder]) {
    System.debug(s.Label + ' ' + s.SortOrder);
}
Database.SaveResult again = Database.insert(new CampaignMemberStatus(CampaignId = c.Id, Label = 'SB NEW', SortOrder = 9), false);
System.debug('a later call ' + again.isSuccess());
