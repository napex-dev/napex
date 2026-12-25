// Id.getSObjectType of key prefixes that several objects share: template objects with no Apex type (CaseComment, IdeaComment) and objects whose prefix names another type.
Map<String, Schema.SObjectType> types = Schema.getGlobalDescribe();
for (String name : new List<String>{ 'CaseComment', 'IdeaComment', 'AccountPartner', 'OpportunityPartner', 'LeadStatus', 'OpportunityStage', 'AssignmentRule', 'WorkflowRule' }) {
    Schema.SObjectType t = types.get(name.toLowerCase());
    if (t == null) {
        System.debug(name + ' is not listed');
        continue;
    }
    String prefix = t.getDescribe().getKeyPrefix();
    System.debug(name + ' prefix ' + prefix);
    try {
        Id i = prefix + '000000000001';
        System.debug(name + ' getSObjectType ' + i.getSObjectType());
    } catch (Exception e) {
        System.debug(name + ' error ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
