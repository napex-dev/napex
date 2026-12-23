public class Base {
  public String baseField = 'base';
}
public class Thing extends Base {
  public String a = 'init';
  public String b;
  public String viaSetter {
    get;
    set { System.debug('setter ' + value); viaSetter = value; }
  }
  public Thing() {
    System.debug('constructor');
  }
}
Thing t = (Thing) JSON.deserialize('{"b": "x", "viaSetter": "v"}', Thing.class);
System.debug(t.a + ' ' + t.b + ' ' + t.viaSetter + ' ' + t.baseField);
Thing u = (Thing) JSON.deserialize('{"baseField": "y"}', Thing.class);
System.debug(u.baseField);
System.debug(JSON.serialize(u));
System.debug(JSON.deserialize('null', Thing.class));
