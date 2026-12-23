Pattern p = Pattern.compile('(\\d+)-(\\w+)');
Matcher m = p.matcher('x 12-ab y 345-cd z');
System.debug(m.matches());
System.debug(m.find());
System.debug(m.group());
System.debug(m.group(0));
System.debug(m.group(1));
System.debug(m.group(2));
System.debug(m.groupCount());
System.debug(m.start() + ' ' + m.end());
System.debug(m.start(1) + ' ' + m.end(2));
System.debug(m.find());
System.debug(m.group(1));
System.debug(m.find());
try { System.debug(m.group()); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
m.reset();
System.debug(m.find());
System.debug(m.group(1));
m = p.matcher('12-ab');
System.debug(m.matches());
System.debug(m.group(1));
System.debug(m.lookingAt());
m = p.matcher('12-ab rest');
System.debug(m.matches());
System.debug(m.lookingAt());
System.debug(m.group());
try { m.group(3); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.group(-1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
Matcher n = Pattern.compile('a(b)?c').matcher('ac');
System.debug(n.matches());
System.debug(n.group(1));
System.debug(n.start(1));
try { Matcher u = p.matcher('zzz'); u.group(); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Matcher u = p.matcher('zzz'); u.start(); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(p.pattern());
System.debug(p.toString());
System.debug(m.pattern() == p);
