// XmlStreamReader: prefixes, default namespaces and lookups, with namespace awareness on and off.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t') + ']'; }
public String fail(Exception e) { return '! ' + e.getTypeName() + ': ' + e.getMessage(); }
public void brief(String label, XmlStreamReader r) {
    System.debug('== ' + label);
    try {
        for (Integer i = 0; i < 60 && r.hasNext(); i++) {
            Integer code = r.next();
            XmlTag tag = r.getEventType();
            String line = code + ' ' + tag.name();
            if (tag == XmlTag.START_ELEMENT || tag == XmlTag.END_ELEMENT) line += ' ' + q(r.getPrefix()) + q(r.getLocalName()) + q(r.getNamespace());
            if (tag == XmlTag.START_ELEMENT) {
                for (Integer a = 0; a < r.getAttributeCount(); a++) line += ' @' + q(r.getAttributePrefix(a)) + q(r.getAttributeLocalName(a)) + q(r.getAttributeNamespace(a)) + '=' + q(r.getAttributeValueAt(a));
            }
            if (tag == XmlTag.CHARACTERS || tag == XmlTag.CDATA || tag == XmlTag.SPACE || tag == XmlTag.COMMENT || tag == XmlTag.DTD || tag == XmlTag.ENTITY_REFERENCE) line += ' ' + q(r.getText());
            if (tag == XmlTag.PROCESSING_INSTRUCTION) line += ' ' + q(r.getPITarget()) + q(r.getPIData());
            System.debug(line);
        }
        System.debug('hasNext ' + r.hasNext());
    } catch (Exception e) {
        System.debug('brief ' + fail(e));
    }
}
brief('default and prefixed', new XmlStreamReader('<a xmlns="urn:d" xmlns:p="urn:p" x="1" p:y="2"><p:b p:z="3"><c xmlns=""><d/></c></p:b><p:e xmlns:p="urn:q"/></a>'));
brief('none', new XmlStreamReader('<a x="1"><b/></a>'));
brief('xml prefix', new XmlStreamReader('<a xml:space="preserve"> </a>'));
brief('undeclared element prefix', new XmlStreamReader('<q:a/>'));
brief('undeclared attribute prefix', new XmlStreamReader('<a q:k="1"/>'));
brief('two colons', new XmlStreamReader('<a:b:c/>'));
XmlStreamReader u0 = new XmlStreamReader('<a xmlns="urn:d" xmlns:p="urn:p" x="1" p:y="2"><p:b p:z="3"><c xmlns=""><d/></c></p:b><p:e xmlns:p="urn:q"/></a>');
u0.setNamespaceAware(false);
brief('unaware default and prefixed', u0);
XmlStreamReader u1 = new XmlStreamReader('<a x="1"><b/></a>');
u1.setNamespaceAware(false);
brief('unaware none', u1);
XmlStreamReader u2 = new XmlStreamReader('<a xml:space="preserve"> </a>');
u2.setNamespaceAware(false);
brief('unaware xml prefix', u2);
XmlStreamReader u3 = new XmlStreamReader('<q:a/>');
u3.setNamespaceAware(false);
brief('unaware undeclared element prefix', u3);
public void ns(XmlStreamReader r) {
    System.debug('-- ' + r.getEventType() + ' count ' + r.getNamespaceCount() + ' attrs ' + (r.isStartElement() ? String.valueOf(r.getAttributeCount()) : '-'));
    for (Integer i = 0; i < r.getNamespaceCount(); i++) System.debug('ns ' + q(r.getNamespacePrefix(i)) + q(r.getNamespaceURIAt(i)));
    for (String p : new List<String>{ 'p', '', 'nope', 'xml', 'xmlns', null }) {
        try { System.debug('uri ' + q(p) + ' ' + q(r.getNamespaceURI(p))); } catch (Exception e) { System.debug('uri ' + q(p) + ' ' + fail(e)); }
    }
    if (!r.isStartElement()) return;
    for (String u : new List<String>{ null, '', 'urn:d', 'urn:p', 'urn:nope' }) {
        for (String n : new List<String>{ 'x', 'y', 'z', null }) {
            try { System.debug('value ' + q(u) + q(n) + ' ' + q(r.getAttributeValue(u, n))); } catch (Exception e) { System.debug('value ' + q(u) + q(n) + ' ' + fail(e)); }
        }
    }
}
XmlStreamReader r = new XmlStreamReader('<a xmlns="urn:d" xmlns:p="urn:p" x="1" p:y="2"><p:b p:z="3"><c xmlns=""><d/></c></p:b><p:e xmlns:p="urn:q"/></a>');
while (r.hasNext()) {
    r.next();
    if (r.isStartElement() || r.isEndElement()) ns(r);
}
