public class Stb_StrCmp implements Comparator<String> {
  public Integer compare(String a, String b) {
    System.debug('compare(' + a + ',' + b + ')');
    return a.length() - b.length();
  }
}
