// Inserting a UserRole makes its Group rows. Pin which Types, and the fields of each.
UserRole r = new UserRole(Name = 'Sb Role One', DeveloperName = 'Sb_Role_One');
insert r;
try {
    List<Group> gs = [SELECT Id, Name, DeveloperName, RelatedId, Type, Email, DoesIncludeBosses, DoesSendEmailToMembers, OwnerId, CreatedDate FROM Group WHERE RelatedId = :r.Id ORDER BY Type];
    System.debug('count ' + gs.size());
    for (Group g : gs) {
        System.debug(g.Type + ' name=' + g.Name + ' dev=' + g.DeveloperName + ' related=' + (g.RelatedId == r.Id)
            + ' prefix=' + String.valueOf(g.Id).left(3) + ' email=' + g.Email + ' bosses=' + g.DoesIncludeBosses
            + ' sendEmail=' + g.DoesSendEmailToMembers + ' ownerIsOrg=' + (g.OwnerId == UserInfo.getOrganizationId())
            + ' created=' + (g.CreatedDate != null) + ' sobjectType=' + g.Id.getSObjectType());
    }
    for (String t : new List<String>{ 'Role', 'RoleAndSubordinates', 'RoleAndSubordinatesInternal', 'Regular', 'Queue' }) {
        System.debug('type ' + t + ' ' + [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id AND Type = :t]);
    }
    System.debug('by developer name ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Role_One']);
    System.debug('by developer name and Role ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Role_One' AND Type = 'Role']);
    System.debug('limit 1 ' + [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1].size());
    Group single = [SELECT Id FROM Group WHERE RelatedId = :r.Id AND Type = 'Role' LIMIT 1];
    System.debug('single ' + (single.Id != null));
} finally {
    delete r;
}
