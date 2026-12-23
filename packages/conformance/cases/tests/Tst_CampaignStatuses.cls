/** A Campaign's member statuses in a test: what a new campaign has, what stands after two more are inserted, and a member moved to a status the campaign does not have. */
@IsTest
private class Tst_CampaignStatuses {
    static String statuses(Id campaignId) {
        List<String> out = new List<String>();
        for (CampaignMemberStatus s : [SELECT Label, IsDefault, HasResponded, SortOrder FROM CampaignMemberStatus WHERE CampaignId = :campaignId ORDER BY Label]) {
            out.add(s.Label + ' ' + s.IsDefault + ' ' + s.HasResponded + ' ' + s.SortOrder);
        }
        return String.join(out, '; ');
    }

    static String member(Id memberId) {
        CampaignMember m = [SELECT Status, HasResponded FROM CampaignMember WHERE Id = :memberId];
        return m.Status + ' ' + m.HasResponded;
    }

    @IsTest
    static void aNewCampaignsStatuses() {
        Campaign c = new Campaign(Name = 'Sb campaign');
        insert c;
        Assert.areEqual('', statuses(c.Id), 'new');
    }

    @IsTest
    static void twoInsertedStatuses() {
        Campaign c = new Campaign(Name = 'Sb campaign');
        insert c;
        insert new List<CampaignMemberStatus>{
            new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb Cold', SortOrder = 10, IsDefault = true, HasResponded = false),
            new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb Warm', SortOrder = 20, IsDefault = false, HasResponded = true)
        };
        Assert.areEqual('', statuses(c.Id), 'after insert');
    }

    @IsTest
    static void aMemberMovedToAnUnknownStatus() {
        Campaign c = new Campaign(Name = 'Sb campaign');
        insert c;
        Contact who = new Contact(LastName = 'Sbmember');
        insert who;
        CampaignMember m = new CampaignMember(CampaignId = c.Id, ContactId = who.Id);
        insert as system m;
        String result = 'inserted ' + member(m.Id);
        m.Status = 'Sb Unknown';
        try {
            update as system m;
            result += ', saved ' + member(m.Id);
        } catch (DmlException e) {
            result += ', ' + e.getMessage();
        }
        Assert.areEqual('', result, 'update');
    }

    @IsTest
    static void aMemberWithNoStatusesGivenOne() {
        Campaign c = new Campaign(Name = 'Sb campaign');
        insert c;
        Contact who = new Contact(LastName = 'Sbmember');
        insert who;
        CampaignMember m = new CampaignMember(CampaignId = c.Id, ContactId = who.Id, Status = 'Responded');
        insert as system m;
        Assert.areEqual('', member(m.Id), 'given');
    }

    @IsTest
    static void membersOfInsertedStatuses() {
        Campaign c = new Campaign(Name = 'Sb campaign');
        insert c;
        insert new List<CampaignMemberStatus>{
            new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb Cold', SortOrder = 10, IsDefault = true, HasResponded = false),
            new CampaignMemberStatus(CampaignId = c.Id, Label = 'Sb Warm', SortOrder = 20, IsDefault = false, HasResponded = true)
        };
        Contact who = new Contact(LastName = 'Sbmember');
        insert who;
        CampaignMember m = new CampaignMember(CampaignId = c.Id, ContactId = who.Id);
        insert as system m;
        String result = 'inserted ' + member(m.Id);
        m.Status = 'sb warm';
        update as system m;
        result += ', warm ' + member(m.Id);
        m.Status = 'Sb Unknown';
        update as system m;
        result += ', unknown ' + member(m.Id);
        Assert.areEqual('', result, 'members');
    }
}
