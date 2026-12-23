public class Ov2 {
  public String n(Object a, String b) { return 'Object,String'; }
  public String n(String a, Object b) { return 'String,Object'; }
}
System.debug(new Ov2().n('a', 'b'));
