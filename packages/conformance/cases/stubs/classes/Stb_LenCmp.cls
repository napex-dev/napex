public class Stb_LenCmp implements Comparator<String> {
  public Integer compare(String a, String b) { return a.length() - b.length(); }
}
