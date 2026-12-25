// escapeHtml4, unescapeHtml4 and escapeXml over characters beyond ASCII and entities beyond the four basic ones.
String text = 'é æ ø å Å € ’ “ – … © ® \u00a0 ß Δ α ♠ ← ™ 中 ž Š œ \' < > & "';
System.debug(text.escapeHtml4());
System.debug(text.escapeXml());
for (String s : new List<String>{ '&eacute;&AElig;&aelig;&Oslash;&aring;&euro;&nbsp;|', '&Alpha;&hearts;&rarr;&trade;&OElig;&scaron;&fnof;&thetasym;', '&apos;&#233;&#x20AC;&#X41;&#10;', '&bogus;&Eacute&amp;amp;&AMP;&#;&#xZ;', '&#128512;&#x1F600;', '&#65 &#x41' }) {
    String u = s.unescapeHtml4();
    System.debug(u + ' ' + u.length());
}
System.debug('&eacute;&apos;&amp;&#233;'.unescapeXml());
