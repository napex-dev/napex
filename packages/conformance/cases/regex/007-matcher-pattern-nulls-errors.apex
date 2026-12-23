Pattern p = Pattern.compile('a');
try { p.matcher(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { p.split(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { p.split(null, 2); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('['); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('a)'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('*a'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('a{2,1}'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('\\'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { Pattern.compile('(?<n>a)(?<n>b)'); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(Pattern.compile('').matcher('').matches());
System.debug(Pattern.compile('').split('abc'));
System.debug(Pattern.compile('').split(''));
System.debug(Pattern.compile('a').split('', 3));
System.debug(Pattern.compile('b').split('abc', 1));
System.debug(Pattern.compile('').pattern() == '');
System.debug(Pattern.quote(''));
System.debug(Pattern.quote('\\E'));
System.debug(Pattern.compile('a').toString());
System.debug(Pattern.compile('').toString());
Matcher m = p.matcher('a');
try { m.group(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.start(1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.end(); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.end(0); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.replaceAll(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.replaceFirst(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
m.find();
try { m.group(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.start(1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.end(-1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.start(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.region(null, 1); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { m.useAnchoringBounds(null); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
System.debug(Pattern.matches('', ''));
System.debug(m.replaceAll(''));
System.debug(Pattern.compile('a').matcher('').replaceAll('x'));
System.debug(Pattern.compile('').matcher('ab').replaceAll('-'));
System.debug(Pattern.compile('(a)|(b)').matcher('b').replaceAll('[$1:$2]'));
