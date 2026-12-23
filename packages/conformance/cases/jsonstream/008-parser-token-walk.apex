JSONParser p = JSON.createParser('{"a":1,"b":[true,false,null,"s",1.5,{"c":"d"}],"e":{},"f":[]}');
System.debug(p.hasCurrentToken());
System.debug(p.getCurrentToken());
System.debug(p.getCurrentName());
while (p.nextToken() != null) {
  System.debug(p.getCurrentToken() + ' name=' + p.getCurrentName() + ' text=' + p.getText() + ' has=' + p.hasCurrentToken());
}
System.debug(p.hasCurrentToken());
System.debug(p.getCurrentToken());
System.debug(p.getCurrentName());
try { System.debug(p.getText()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(p.nextToken());
System.debug(p.nextValue());
JSONParser q = JSON.createParser('[1,"a",[2,3]]');
while (q.nextToken() != null) {
  System.debug(q.getCurrentToken() + ' name=' + q.getCurrentName() + ' text=' + q.getText());
}
JSONParser r = JSON.createParser('"just a string"');
System.debug(r.nextToken() + ' ' + r.getText());
System.debug(r.nextToken());
JSONParser s = JSON.createParser('42');
System.debug(s.nextToken() + ' ' + s.getText());
JSONParser t = JSON.createParser('null');
System.debug(t.nextToken() + ' [' + t.getText() + ']');
JSONParser u = JSON.createParser('{"k":"v"}');
u.nextToken();
u.nextToken();
System.debug(u.getCurrentName() + ' ' + u.getText());
u.nextToken();
System.debug(u.getCurrentName() + ' ' + u.getText());
System.debug(u.nextToken() + ' name=' + u.getCurrentName());
