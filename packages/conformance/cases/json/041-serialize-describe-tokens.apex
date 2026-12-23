// JSON.serialize of schema tokens: an SObjectField and an SObjectType, alone and inside a list, a map and an object.
Schema.SObjectField f = Account.Description;
Schema.SObjectType t = Account.SObjectType;
Object[] values = new Object[] { f, t, new List<Schema.SObjectField>{ f }, new Map<String, Schema.SObjectField>{ 'a' => f }, new List<Schema.SObjectType>{ t } };
for (Object v : values) {
  try {
    System.debug('serialize -> ' + JSON.serialize(v));
  } catch (Exception e) {
    System.debug('serialize -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
  try {
    System.debug('serialize no nulls -> ' + JSON.serialize(v, false));
  } catch (Exception e) {
    System.debug('serialize no nulls -> ' + e.getTypeName() + ': ' + e.getMessage());
  }
}
