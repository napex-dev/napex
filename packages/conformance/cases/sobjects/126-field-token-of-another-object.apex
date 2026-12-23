// An SObjectField token of one object used on a record of another: get, put, isSet, getPopulatedFieldsAsMap stay quiet, the rest refuse.
Opportunity o = new Opportunity(Name = 'o');
Schema.SObjectField accountName = Account.Name;
Schema.SObjectField accountId = Account.Id;
Schema.SObjectField groupName = Group.Name;
Schema.SObjectField ownField = Opportunity.Name;
for (Schema.SObjectField f : new List<Schema.SObjectField>{ accountName, accountId, groupName, ownField }) {
  try {
    System.debug('get ' + f + ' -> ' + o.get(f));
  } catch (Exception e) {
    System.debug('get ' + f + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
  try {
    o.put(f, 'v');
    System.debug('put ' + f + ' ok');
  } catch (Exception e) {
    System.debug('put ' + f + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
  try {
    System.debug('isSet ' + f + ' -> ' + o.isSet(f));
  } catch (Exception e) {
    System.debug('isSet ' + f + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
SObject generic = new Opportunity(Name = 'g');
try {
  System.debug('generic ' + generic.get(Account.Name));
} catch (Exception e) {
  System.debug('generic -> ' + e.getTypeName() + ': ' + e.getMessage());
}
