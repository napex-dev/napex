// What Pattern.split says for a null limit.
Integer limitTo;
try { System.debug(Pattern.compile('a').split('banana', limitTo)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
