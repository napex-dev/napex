public class Sb_SoqlBindFields {
  private static String staticName = 'Bind Field A';
  private List<String> names = new List<String>{ 'Bind Field A', 'Bind Field B' };
  public String missingLocalCheck;

  public List<Account> byInstanceField() {
    return (List<Account>) Database.query('SELECT Name FROM Account WHERE Name IN :names ORDER BY Name');
  }

  public List<Account> byStaticField() {
    return (List<Account>) Database.query('SELECT Name FROM Account WHERE Name = :staticName');
  }

  public List<Account> byLocalShadowingField() {
    String staticName = 'Bind Field B';
    return (List<Account>) Database.query('SELECT Name FROM Account WHERE Name = :staticName');
  }

  public List<Account> byMissingName() {
    try {
      return (List<Account>) Database.query('SELECT Name FROM Account WHERE Name = :nothingByThisName');
    } catch (Exception e) {
      System.debug(e.getTypeName() + ': ' + e.getMessage());
      return null;
    }
  }
}
