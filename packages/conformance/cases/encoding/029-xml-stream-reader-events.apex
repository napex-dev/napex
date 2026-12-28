// XmlStreamReader: every getter at every event, and the XmlTag enum.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t') + ']'; }
public String fail(Exception e) { return '! ' + e.getTypeName() + ': ' + e.getMessage(); }
public void dump(XmlStreamReader r) {
    try { System.debug('  getEventType ' + q(r.getEventType())); } catch (Exception e) { System.debug('  getEventType ' + fail(e)); }
    try { System.debug('  getLocalName ' + q(r.getLocalName())); } catch (Exception e) { System.debug('  getLocalName ' + fail(e)); }
    try { System.debug('  getPrefix ' + q(r.getPrefix())); } catch (Exception e) { System.debug('  getPrefix ' + fail(e)); }
    try { System.debug('  getNamespace ' + q(r.getNamespace())); } catch (Exception e) { System.debug('  getNamespace ' + fail(e)); }
    try { System.debug('  getText ' + q(r.getText())); } catch (Exception e) { System.debug('  getText ' + fail(e)); }
    try { System.debug('  hasName ' + q(r.hasName())); } catch (Exception e) { System.debug('  hasName ' + fail(e)); }
    try { System.debug('  hasText ' + q(r.hasText())); } catch (Exception e) { System.debug('  hasText ' + fail(e)); }
    try { System.debug('  isStartElement ' + q(r.isStartElement())); } catch (Exception e) { System.debug('  isStartElement ' + fail(e)); }
    try { System.debug('  isEndElement ' + q(r.isEndElement())); } catch (Exception e) { System.debug('  isEndElement ' + fail(e)); }
    try { System.debug('  isCharacters ' + q(r.isCharacters())); } catch (Exception e) { System.debug('  isCharacters ' + fail(e)); }
    try { System.debug('  isWhiteSpace ' + q(r.isWhiteSpace())); } catch (Exception e) { System.debug('  isWhiteSpace ' + fail(e)); }
    try { System.debug('  getPITarget ' + q(r.getPITarget())); } catch (Exception e) { System.debug('  getPITarget ' + fail(e)); }
    try { System.debug('  getPIData ' + q(r.getPIData())); } catch (Exception e) { System.debug('  getPIData ' + fail(e)); }
    try { System.debug('  getVersion ' + q(r.getVersion())); } catch (Exception e) { System.debug('  getVersion ' + fail(e)); }
    try { System.debug('  getAttributeCount ' + q(r.getAttributeCount())); } catch (Exception e) { System.debug('  getAttributeCount ' + fail(e)); }
    try { System.debug('  getNamespaceCount ' + q(r.getNamespaceCount())); } catch (Exception e) { System.debug('  getNamespaceCount ' + fail(e)); }
    try { System.debug('  getLocation ' + q(r.getLocation())); } catch (Exception e) { System.debug('  getLocation ' + fail(e)); }
    try { System.debug('  getAttributeLocalName ' + q(r.getAttributeLocalName(0))); } catch (Exception e) { System.debug('  getAttributeLocalName ' + fail(e)); }
    try { System.debug('  getAttributeNamespace ' + q(r.getAttributeNamespace(0))); } catch (Exception e) { System.debug('  getAttributeNamespace ' + fail(e)); }
    try { System.debug('  getAttributePrefix ' + q(r.getAttributePrefix(0))); } catch (Exception e) { System.debug('  getAttributePrefix ' + fail(e)); }
    try { System.debug('  getAttributeType ' + q(r.getAttributeType(0))); } catch (Exception e) { System.debug('  getAttributeType ' + fail(e)); }
    try { System.debug('  getAttributeValueAt ' + q(r.getAttributeValueAt(0))); } catch (Exception e) { System.debug('  getAttributeValueAt ' + fail(e)); }
    try { System.debug('  getNamespacePrefix ' + q(r.getNamespacePrefix(0))); } catch (Exception e) { System.debug('  getNamespacePrefix ' + fail(e)); }
    try { System.debug('  getNamespaceURIAt ' + q(r.getNamespaceURIAt(0))); } catch (Exception e) { System.debug('  getNamespaceURIAt ' + fail(e)); }
}
public void walk(String label, XmlStreamReader r) {
    System.debug('== ' + label);
    dump(r);
    try {
        for (Integer i = 0; i < 40 && r.hasNext(); i++) {
            System.debug('next ' + r.next());
            dump(r);
        }
        System.debug('hasNext ' + r.hasNext());
    } catch (Exception e) {
        System.debug('walk ' + fail(e));
    }
}
walk('document', new XmlStreamReader('<?xml version="1.0" encoding="UTF-8"?>\n<root a="1" b="">\n  <item>one</item>\n  <empty/>\n</root>'));
walk('no declaration', new XmlStreamReader('<p:a xmlns:p="urn:p" p:k="v"><!--c--><?pi some data ?><![CDATA[x<y]]></p:a>'));
System.debug('values ' + XmlTag.values());
for (XmlTag t : XmlTag.values()) System.debug(t.name() + ' ' + t.ordinal());
System.debug(XmlTag.valueOf('CDATA') == XmlTag.CDATA);
