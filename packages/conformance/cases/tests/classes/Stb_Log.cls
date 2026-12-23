public class Stb_Log {
  private static List<String> lines = new List<String>();
  public static void add(String s) { lines.add(s); }
  /** Everything logged, for a failure message, so the recording pins it. */
  public static String text() { return '\n' + String.join(lines, '\n'); }
  public static String err(Exception e) { return e.getTypeName() + ': ' + e.getMessage(); }
}
