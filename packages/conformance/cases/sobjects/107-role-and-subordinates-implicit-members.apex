// A parent and a child role: what the org lists as GroupMember rows of the role groups themselves.
UserRole parent = new UserRole(Name = 'Sb Role Parent', DeveloperName = 'Sb_Role_Parent');
insert parent;
UserRole child = new UserRole(Name = 'Sb Role Child', DeveloperName = 'Sb_Role_Child', ParentRoleId = parent.Id);
insert child;
try {
    Map<Id, Group> groups = new Map<Id, Group>([SELECT Id, Type, DeveloperName, RelatedId FROM Group WHERE RelatedId IN (:parent.Id, :child.Id)]);
    System.debug('groups ' + groups.size());
    List<String> lines = new List<String>();
    for (Group g : groups.values()) {
        List<String> members = new List<String>();
        for (GroupMember gm : [SELECT UserOrGroupId FROM GroupMember WHERE GroupId = :g.Id]) {
            Group m = groups.get(gm.UserOrGroupId);
            members.add(m == null ? 'other' : (m.DeveloperName + '/' + m.Type));
        }
        members.sort();
        lines.add(g.DeveloperName + '/' + g.Type + ' -> ' + members);
    }
    lines.sort();
    for (String line : lines) System.debug(line);
    // moving the child out from under the parent
    child.ParentRoleId = null;
    update child;
    Group sub = [SELECT Id FROM Group WHERE RelatedId = :parent.Id AND Type = 'RoleAndSubordinates' LIMIT 1];
    System.debug('after the move ' + [SELECT COUNT() FROM GroupMember WHERE GroupId = :sub.Id]);
} finally {
    delete child;
    delete parent;
}
