// XmlStreamReader: carriage returns, and a namespace switch made after reading started.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r') + ']'; }
public void trace(String xml, Boolean coalescing) {
    System.debug('== ' + q(xml) + ' ' + coalescing);
    XmlStreamReader r = new XmlStreamReader(xml);
    r.setCoalescing(coalescing);
    while (r.hasNext()) {
        r.next();
        String line = r.getEventType().name() + ' ' + r.getLocation();
        if (r.hasText()) line += ' ' + q(r.getText());
        if (r.getEventType() == XmlTag.PROCESSING_INSTRUCTION) line += ' ' + q(r.getPIData());
        System.debug(line);
    }
}
trace('<a>a\r\nb</a>', false);
trace('<a>a\r\nb</a>', true);
trace('<a>\r\nab</a>', false);
trace('<a>\r\nab</a>', true);
trace('<a>ab\r\n</a>', false);
trace('<a>ab\r\n</a>', true);
trace('<a>a\r\n\r\nb\r\nc</a>', false);
trace('<a>a\r\n\r\nb\r\nc</a>', true);
trace('<a>a\rb\rc\rd</a>', false);
trace('<a>a\rb\rc\rd</a>', true);
trace('<a>\r\n  <b/>\r\n</a>', false);
trace('<a>\r\n  <b/>\r\n</a>', true);
trace('<a><!--x\r\ny--><![CDATA[x\r\ny]]><?p x\r\ny?></a>', false);
trace('<a><!--x\r\ny--><![CDATA[x\r\ny]]><?p x\r\ny?></a>', true);
trace('<a>a&amp;\r\nb\r&amp;c</a>', false);
trace('<a>a&amp;\r\nb\r&amp;c</a>', true);
XmlStreamReader late = new XmlStreamReader('<p:a xmlns:p="u"><p:b p:k="1"/></p:a>');
late.next();
late.setNamespaceAware(false);
System.debug(q(late.getPrefix()) + q(late.getLocalName()) + q(late.getNamespace()) + late.getNamespaceCount());
late.next();
System.debug(q(late.getPrefix()) + q(late.getLocalName()) + q(late.getNamespace()) + late.getAttributeCount() + q(late.getAttributeNamespace(0)));
XmlStreamReader early = new XmlStreamReader('<p:a xmlns:p="u"/>');
early.setNamespaceAware(false);
early.setNamespaceAware(true);
early.next();
System.debug(q(early.getPrefix()) + q(early.getLocalName()) + q(early.getNamespace()));
XmlStreamReader deep = new XmlStreamReader('<a>'.repeat(120) + '</a>'.repeat(120));
Integer events = 0;
while (deep.hasNext()) {
    deep.next();
    events++;
}
System.debug('deep ' + events);
