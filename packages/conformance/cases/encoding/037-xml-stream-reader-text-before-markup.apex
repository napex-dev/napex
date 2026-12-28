// The location of a text that is not coalesced and ends at CDATA, a comment or an instruction, short and past the parser's first load.
public void trace(String xml) {
    XmlStreamReader r = new XmlStreamReader(xml);
    System.debug('== ' + xml.length() + ' ' + xml.left(20));
    try {
        for (Integer i = 0; i < 8 && r.hasNext(); i++) {
            r.next();
            System.debug(r.getEventType().name() + ' ' + r.getLocation());
        }
    } catch (Exception e) {
        System.debug('! ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (Integer n : new List<Integer>{ 2, 100, 8150 }) {
    String t = 'x'.repeat(n);
    trace('<a>' + t + '<![CDATA[c]]></a>');
    trace('<a>' + t + '<!--c--></a>');
    trace('<a>' + t + '<?p c?></a>');
    trace('<a>' + t + '<b/></a>');
    trace('<a>x&amp;' + t + '<![CDATA[c]]></a>');
    trace('<a>x]' + t + '<![CDATA[c]]></a>');
    trace('<a>x\n' + t + '<![CDATA[c]]></a>');
}
