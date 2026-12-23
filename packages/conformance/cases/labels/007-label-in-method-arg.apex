List<String> parts = Label.Sb_Hello.split(' ');
System.debug(parts);
Map<String, String> m = new Map<String, String>{ Label.Sb_Hello => Label.Sb_Format };
System.debug(m.get('Hello from the label'));
String s = null;
s = Label.Sb_Hello;
System.debug(s.substring(0, 5));
