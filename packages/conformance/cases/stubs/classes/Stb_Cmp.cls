public class Stb_Cmp implements Comparator<Integer> {
  public Integer calls = 0;
  public Integer compare(Integer a, Integer b) {
    calls++;
    if (a == null || b == null) return a == b ? 0 : (a == null ? -1 : 1);
    return b - a;
  }
}
