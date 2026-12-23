System.debug(Pattern.matches('[a-z]+', 'abc'));
System.debug(Pattern.matches('[a-z]+', 'abc1'));
System.debug(Pattern.matches('[a-z]', 'abc'));
System.debug(Pattern.matches('', ''));
System.debug(Pattern.matches('a.*', 'a\nb'));
System.debug(Pattern.matches('(?s)a.*', 'a\nb'));
System.debug(Pattern.matches('A', 'a'));
System.debug(Pattern.matches('(?i)A', 'a'));
System.debug(Pattern.matches('\\d{3}-\\d{2}', '123-45'));
System.debug(Pattern.matches('^abc$', 'abc'));
System.debug(Pattern.matches('^[\\w.+-]+@[\\w-]+\\.[\\w.]+$', 'a.b+c@x-y.dk'));
System.debug(Pattern.matches('\\p{Alpha}+', 'abc'));
System.debug(Pattern.matches('\\p{Upper}\\p{Lower}+', 'Abc'));
System.debug(Pattern.matches('[^\\s]+', 'ab c'));
System.debug(Pattern.matches('a|b', 'b'));
System.debug(Pattern.matches('a|b', 'ab'));
System.debug(Pattern.matches('\\w+', 'æøå'));
System.debug(Pattern.matches('.', 'æ'));
try { System.debug(Pattern.matches('(', 'a')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug(Pattern.matches(null, 'a')); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
try { System.debug(Pattern.matches('a', null)); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }
