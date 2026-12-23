// Id.getSObjectType of an Id built from the key prefix of an object that has no Apex type of its own (CaseComment, histories), against one that has.
for (Schema.SObjectType t : new List<Schema.SObjectType>{ Schema.Account.SObjectType, Schema.CaseComment.SObjectType, Schema.AccountHistory.SObjectType, Schema.ContactHistory.SObjectType }) {
    String prefix = t.getDescribe().getKeyPrefix();
    System.debug(t + ' prefix length ' + (prefix == null ? -1 : prefix.length()));
    try {
        Id i = prefix + '000000000000';
        System.debug(t + ' getSObjectType ' + i.getSObjectType());
    } catch (Exception e) {
        System.debug(t + ' error ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
