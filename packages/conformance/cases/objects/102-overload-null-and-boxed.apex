public class Ov3 {
  public String u(Integer a) { return 'Integer'; }
  public String u(String a) { return 'String'; }
}
System.debug(new Ov3().u(null));
