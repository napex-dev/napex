public class Item {
  public Integer count;
}
try {
  JSON.deserialize('{"count": "abc"}', Item.class);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
