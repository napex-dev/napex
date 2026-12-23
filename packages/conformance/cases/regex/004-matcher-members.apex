Matcher m = Pattern.compile('(\\d+)').matcher('a1b22c333');
System.debug(m.find(0));
System.debug(m.group());
System.debug(m.find(3));
System.debug(m.group() + ' ' + m.start() + ' ' + m.end());
System.debug(m.find(9));
System.debug(m.find(2));
System.debug(m.group());
System.debug(m.find());
System.debug(m.group());
System.debug(m.find(0));
System.debug(m.find());
System.debug(m.group());
try { m.find(-1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.find(10); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(m.find(9));
System.debug(m.reset('x9y').find());
System.debug(m.group());
System.debug(m.reset('').find());
try { m.reset(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(m.toString());
m.reset('a12');
m.find();
System.debug(m.toString());
System.debug(m.usePattern(Pattern.compile('[a-z]')) == m);
System.debug(m.toString());
System.debug(m.reset().find());
System.debug(m.group());
System.debug(m.pattern().pattern());
try { m.usePattern(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(Matcher.quoteReplacement('a$b\\c'));
System.debug(Matcher.quoteReplacement(''));
try { Matcher.quoteReplacement(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug('x'.replaceAll('x', Matcher.quoteReplacement('$1\\')));
System.debug(Pattern.compile('(a)(b)?').matcher('a').toString());
System.debug(m.reset() == m);
System.debug(m.reset('a') == m);
System.debug(m.usePattern(m.pattern()) == m);
