// XmlStreamReader: locations, long text, switches made late, names without namespaces and reading past the end.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r') + ']'; }
public String fail(Exception e) { return '! ' + e.getTypeName() + ': ' + e.getMessage(); }
public String at(XmlStreamReader r) {
    String line = r.getEventType().name() + ' ' + r.getLocation() + ' text ' + r.hasText() + ' name ' + r.hasName() + ' ws ' + r.isWhiteSpace();
    if (r.hasText()) line += ' ' + (r.getText().length() > 60 ? String.valueOf(r.getText().length()) : q(r.getText()));
    return line;
}
public void trace(String label, XmlStreamReader r) {
    System.debug('== ' + label);
    try {
        System.debug(at(r));
        for (Integer i = 0; i < 60 && r.hasNext(); i++) {
            r.next();
            System.debug(at(r));
        }
    } catch (Exception e) {
        System.debug(fail(e));
    }
}
trace('mixed', new XmlStreamReader('<?xml version="1.0"?>\r\n<!--a-->\n<a>x&amp;y<!--c-->z<?p d?>w<![CDATA[ ]]>v&#65;</a>\n<!--e-->\n'));
trace('doctype', new XmlStreamReader('<?xml version="1.0"?>\n<!DOCTYPE a [<!ENTITY t "T">]>\n<a>1&t;2&t;&t;<b/>&t;</a>'));
trace('multi line', new XmlStreamReader('<a\n  k="1"\n>two\nlines\n<b\n/></a\n>'));
trace('empty entity and crlf attribute', new XmlStreamReader('<a k="x\r\ny">]</a>'));
trace('brackets', new XmlStreamReader('<a>a]b]]c&lt;]</a>'));
trace('space after root name', new XmlStreamReader('<a ></a >'));
XmlStreamReader c0 = new XmlStreamReader('<?xml version="1.0"?>\r\n<!--a-->\n<a>x&amp;y<!--c-->z<?p d?>w<![CDATA[ ]]>v&#65;</a>\n<!--e-->\n');
c0.setCoalescing(true);
trace('coalescing mixed', c0);
XmlStreamReader c1 = new XmlStreamReader('<?xml version="1.0"?>\n<!DOCTYPE a [<!ENTITY t "T">]>\n<a>1&t;2&t;&t;<b/>&t;</a>');
c1.setCoalescing(true);
trace('coalescing doctype', c1);
String big = 'abcdefghij'.repeat(2000);
trace('long', new XmlStreamReader('<a k="' + big + '">' + 'abcdefg'.repeat(1100) + '<!--' + big + '--><![CDATA[' + big + ']]>' + 'abcdefg'.repeat(1100) + '</a>'));
System.debug(String.valueOf(new XmlStreamReader('<a>\n' + big + '</a>')));
System.debug(String.valueOf(new XmlStreamReader('')));

XmlStreamReader late = new XmlStreamReader('<a>x<![CDATA[y]]>z<p:b xmlns:p="u">m&amp;n</p:b></a>');
late.next();
late.next();
System.debug(at(late));
late.setCoalescing(true);
late.setNamespaceAware(false);
System.debug(at(late));
trace('switched late', late);

public void names(XmlStreamReader r) {
    String line = r.getEventType().name() + ' ' + q(r.getPrefix()) + q(r.getLocalName()) + q(r.getNamespace());
    System.debug(line);
    try { System.debug('count ' + r.getNamespaceCount()); } catch (Exception e) { System.debug(fail(e)); }
    try { System.debug('ns0 ' + q(r.getNamespacePrefix(0))); } catch (Exception e) { System.debug(fail(e)); }
    try { System.debug('uri0 ' + q(r.getNamespaceURIAt(0))); } catch (Exception e) { System.debug(fail(e)); }
    try { System.debug('uri p ' + q(r.getNamespaceURI('p')) + q(r.getNamespaceURI('')) + q(r.getNamespaceURI('xml'))); } catch (Exception e) { System.debug(fail(e)); }
    try { System.debug('value ' + q(r.getAttributeValue(null, 'k')) + q(r.getAttributeValue(null, 'p:k')) + q(r.getAttributeValue('u', 'k'))); } catch (Exception e) { System.debug(fail(e)); }
}
XmlStreamReader u = new XmlStreamReader('<p:a xmlns:p="u" xmlns="d" p:k="1" k="2"><b/></p:a>');
u.setNamespaceAware(false);
while (u.hasNext()) {
    u.next();
    names(u);
}
trace('unaware unbound and repeated', unawareOf('<q:a q:k="1"/>'));
public XmlStreamReader unawareOf(String xml) {
    XmlStreamReader r = new XmlStreamReader(xml);
    r.setNamespaceAware(false);
    return r;
}
XmlStreamReader aware = new XmlStreamReader('<a xmlns="d" k="1">t</a>');
aware.setNamespaceAware(true);
aware.setCoalescing(false);
while (aware.hasNext()) {
    aware.next();
    try { System.debug('value ' + q(aware.getAttributeValue(null, 'k'))); } catch (Exception e) { System.debug(fail(e)); }
}
for (Integer i = 0; i < 2; i++) {
    try { System.debug('past ' + aware.next() + ' ' + aware.hasNext() + ' ' + aware.getEventType()); } catch (Exception e) { System.debug(fail(e)); }
}
