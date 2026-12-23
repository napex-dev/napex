JSONParser p = JSON.createParser('{"i":42,"l":9876543210,"d":1.5,"dec":2.50,"t":true,"f":false,"n":null,"s":"text","big":1e400,"neg":-7,"exp":1.5e3,"zero":0,"ds":"2024-03-09","dts":"2024-03-09T14:05:07.000Z","tms":"14:05:07.008Z","id":"001000000000001AAA","b64":"aGVsbG8=","ns":"123","bs":"true"}');
p.nextToken();
while (p.nextToken() != null) {
  if (p.getCurrentToken() != JSONToken.FIELD_NAME) continue;
  String name = p.getCurrentName();
  p.nextToken();
  JSONToken tok = p.getCurrentToken();
  String out = name + ' ' + tok + ' text=' + p.getText();
  try { out += ' int=' + p.getIntegerValue(); } catch (Exception e) { out += ' int!' + e.getTypeName() + ':' + e.getMessage(); }
  try { out += ' long=' + p.getLongValue(); } catch (Exception e) { out += ' long!' + e.getTypeName() + ':' + e.getMessage(); }
  try { out += ' dec=' + p.getDecimalValue(); } catch (Exception e) { out += ' dec!' + e.getTypeName() + ':' + e.getMessage(); }
  try { out += ' dbl=' + p.getDoubleValue(); } catch (Exception e) { out += ' dbl!' + e.getTypeName() + ':' + e.getMessage(); }
  try { out += ' bool=' + p.getBooleanValue(); } catch (Exception e) { out += ' bool!' + e.getTypeName() + ':' + e.getMessage(); }
  System.debug(out);
}
