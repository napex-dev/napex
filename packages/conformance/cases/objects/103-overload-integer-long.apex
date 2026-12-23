public class Ov4 {
  public String t(Integer a, Long b) { return 'Integer,Long'; }
  public String t(Long a, Integer b) { return 'Long,Integer'; }
}
System.debug(new Ov4().t(1, 1));
