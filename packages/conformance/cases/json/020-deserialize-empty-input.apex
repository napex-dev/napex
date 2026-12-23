public class Item { public String a; }
for (Type t : new List<Type>{ Item.class, List<String>.class, Account.class, List<Account>.class }) {
  for (String input : new List<String>{ '', ' ', 'null', '{}', '[]' }) {
    try {
      Object o = JSON.deserialize(input, t);
      System.debug(t + ' [' + input + '] ok ' + o);
    } catch (Exception e) {
      System.debug(t + ' [' + input + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
  }
}
