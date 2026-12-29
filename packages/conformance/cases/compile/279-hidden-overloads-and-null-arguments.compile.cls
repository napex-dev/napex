public class Cmp_HiddenOverloads {
  void m0() { Datetime.newInstance(Date.today()); }
  void m1() { Date.today('x'); }
  void m2() { Date.valueOf(null); }
  void m3() { Datetime.newInstance(null); }
  void m4(Datetime v) { v.addDays(null); }
  void m5(Datetime v, Double p) { v.addDays(p); }
  void m6() { Integer.valueOf(null); }
  void m7() { Double.valueOf(null); }
  void m8() { System.Math.roundToLong(null); }
  void m9(System.JSONGenerator v) { v.writeNumber(null); }
  void m10(System.JSONGenerator v, String p) { v.writeNumberField(p, null); }
  void m11(Integer v) { v.format(1); }
  void m12(Long v) { v.format(1); }
  void m13(Double v) { v.format(1); }
  void m14(Long v) { v.intValue(1); }
  void m15(Double v) { v.intValue(1); }
  void m16(Double v) { v.longValue(1); }
  void m17(Decimal v, Decimal p) { v.divide(p); }
  void m18(String p, Map<String, String> m) { Database.getQueryLocator(p, m); }
  void m19(String p) { Database.getQueryLocator(p, null); }
}
