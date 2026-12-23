List<String> out = new List<String>();
try { out.add('passwords_dont_match ' + Label.site.passwords_dont_match); } catch (Exception e) { out.add('passwords_dont_match ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('sys ' + System.Label.site.passwords_dont_match); } catch (Exception e) { out.add('sys ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
