Matcher m = Pattern.compile('\\d+').matcher('12ab345cd67');
System.debug(m.regionStart() + ' ' + m.regionEnd());
System.debug(m.hasAnchoringBounds() + ' ' + m.hasTransparentBounds());
System.debug(m.region(2, 8) == m);
System.debug(m.regionStart() + ' ' + m.regionEnd());
System.debug(m.toString());
System.debug(m.find());
System.debug(m.group() + ' ' + m.start() + ' ' + m.end());
System.debug(m.find());
System.debug(m.find());
System.debug(m.reset().regionStart() + ' ' + m.regionEnd());
m.region(5, 7);
System.debug(m.find());
System.debug(m.group());
m.region(4, 6);
System.debug(m.lookingAt());
System.debug(m.group());
System.debug(m.matches());
System.debug(m.group());
m.region(3, 3);
System.debug(m.find());
System.debug(m.matches());
m.region(0, 0);
System.debug(m.regionStart() + ' ' + m.regionEnd());
try { m.region(-1, 3); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.region(0, 12); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.region(5, 2); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.region(12, 12); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(m.regionStart() + ' ' + m.regionEnd());
m.region(0, 11);
System.debug(m.regionStart() + ' ' + m.regionEnd());
m.region(2, 5);
m.reset('abc');
System.debug(m.regionStart() + ' ' + m.regionEnd());
// anchoring bounds: ^ and $ against the region (default) or the whole input
Matcher a = Pattern.compile('^b+$').matcher('abbba');
a.region(1, 4);
System.debug(a.hasAnchoringBounds());
System.debug(a.matches());
System.debug(a.find(1));
a.region(1, 4);
System.debug(a.find());
System.debug(a.useAnchoringBounds(false) == a);
System.debug(a.hasAnchoringBounds());
System.debug(a.find());
a.useAnchoringBounds(true);
a.region(1, 4);
System.debug(a.find());
Matcher w = Pattern.compile('\\Ab+\\z').matcher('abbba');
w.region(1, 4);
System.debug(w.find());
// transparent bounds: lookaround across the region edge
Matcher t = Pattern.compile('(?<=a)b+(?=a)').matcher('abbba');
t.region(1, 4);
System.debug(t.hasTransparentBounds());
System.debug(t.find());
System.debug(t.useTransparentBounds(true) == t);
System.debug(t.hasTransparentBounds());
t.region(1, 4);
System.debug(t.find());
System.debug(t.group());
// whole-input region: the bounds make no difference
Matcher f = Pattern.compile('^b+$').matcher('bbb');
f.useAnchoringBounds(false);
System.debug(f.find());
f.useTransparentBounds(true);
System.debug(f.reset().find());
