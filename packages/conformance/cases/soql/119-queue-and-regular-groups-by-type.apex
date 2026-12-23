// Group rows inserted directly: Regular and Queue, found by DeveloperName and Type (the Id and Name forms the suites use).
Group reg = new Group(Name = 'Sb Reg Group', DeveloperName = 'Sb_Same_Name', Type = 'Regular');
Group que = new Group(Name = 'Sb Queue Group', DeveloperName = 'Sb_Same_Name', Type = 'Queue');
try {
    insert reg;
    try {
        insert que;
        System.debug('same developer name ok');
    } catch (Exception e) {
        System.debug('same developer name ' + e.getTypeName() + ': ' + e.getMessage());
    }
    System.debug('by name ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Same_Name']);
    System.debug('queue ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Same_Name' AND Type = 'Queue']);
    System.debug('regular ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Same_Name' AND Type = 'Regular']);
    List<Group> back = [SELECT Name, DeveloperName, Type, RelatedId, DoesIncludeBosses, DoesSendEmailToMembers FROM Group WHERE DeveloperName = 'Sb_Same_Name' ORDER BY Type];
    for (Group g : back) System.debug(g.Type + ' | ' + g.Name + ' | ' + g.RelatedId + ' | ' + g.DoesIncludeBosses + ' | ' + g.DoesSendEmailToMembers);
    System.debug('both types ' + [SELECT COUNT() FROM Group WHERE DeveloperName = 'Sb_Same_Name' AND Type IN ('Queue', 'Regular')]);
    System.debug('by relationship ' + [SELECT COUNT() FROM GroupMember WHERE Group.DeveloperName = 'Sb_Same_Name' AND Group.Type = 'Regular']);
    Id missing;
    try {
        missing = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_No_Such_Queue' AND Type = 'Queue'].Id;
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
} finally {
    List<Group> rest = new List<Group>();
    for (Group g : [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Same_Name']) rest.add(g);
    delete rest;
}
