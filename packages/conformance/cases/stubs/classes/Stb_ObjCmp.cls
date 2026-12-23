public class Stb_ObjCmp implements Comparator<Object> {
  public Integer compare(Object a, Object b) { return String.valueOf(a).compareTo(String.valueOf(b)); }
}
