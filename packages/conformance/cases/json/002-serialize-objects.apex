public class Part {
  public String name = 'n';
  public Integer count;
}
public class Wrapper {
  public Integer b = 2;
  public String a = 'x';
  public Part item = new Part();
  public List<Part> items = new List<Part>{ new Part() };
  public transient String hidden = 'h';
  public Map<String, Integer> byName = new Map<String, Integer>{ 'k' => 1 };
  public String prop { get; set; }
  public String computed { get { return 'c'; } }
}
Wrapper o = new Wrapper();
System.debug(JSON.serialize(o));
System.debug(JSON.serialize(o, true));
System.debug(JSON.serialize(o, false));
System.debug(JSON.serialize(new List<Wrapper>{ o }, true));
