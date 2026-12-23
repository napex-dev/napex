public class Item {
  public Integer count;
}
try {
  JSON.deserialize('{"Nope__c": 1}', Account.class);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  JSON.deserialize('[1]', Item.class);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
  JSON.deserializeStrict('{"count": 1, "other": 2}', Item.class);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
