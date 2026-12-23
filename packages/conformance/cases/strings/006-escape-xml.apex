System.debug('<tag attr="A & B">O\'Brien</tag>'.escapeXml());
System.debug('&amp; &#65; &unknown;'.escapeXml());
System.debug('Æøå é € 中文 😀'.escapeXml());
System.debug('a\tb\nc\rd'.escapeXml());
System.debug('[' + ''.escapeXml() + ']');
String missing = null;
try { System.debug(missing.escapeXml()); }
catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
