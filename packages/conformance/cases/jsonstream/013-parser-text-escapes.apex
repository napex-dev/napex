JSONParser p = JSON.createParser('{"k\\"ey":"quote \\" back \\\\ nl \\n tab \\t slash \\/ uni \\u00e9 \\u20ac emoji \\ud83d\\ude00","raw":"é€😀","sp":"  padded  ","num":-0.0,"num2":1E2,"num3":0.10,"num4":123456789012345678901234567890}');
while (p.nextToken() != null) {
  System.debug(p.getCurrentToken() + ' [' + p.getText() + '] name=[' + p.getCurrentName() + ']');
}
JSONParser q = JSON.createParser('  \n\t [ 1 , 2 ]  \n');
while (q.nextToken() != null) { System.debug(q.getCurrentToken() + ' ' + q.getText()); }
JSONParser r = JSON.createParser('{"a":1,"a":2}');
while (r.nextToken() != null) { System.debug(r.getCurrentToken() + ' ' + r.getText()); }
JSONParser s = JSON.createParser('[1,2]');
System.debug(s.nextToken() + ' ' + s.getText());
System.debug(s.nextToken() + ' ' + s.getText());
System.debug(s.nextToken() + ' ' + s.getText());
System.debug(s.nextToken() + ' ' + s.getText());
