// Where one event ends and the location it answers, around the parser's first load (64 characters) and its buffer (8192): text, CDATA, comments, instructions, attributes, tags and line breaks, not coalescing and coalescing.
public String q(String s) { return s == null ? 'null' : s.length() > 40 ? s.length() + ':[' + s.left(8).replace('\n', '\\n').replace('\r', '\\r') + '..' + s.right(8).replace('\n', '\\n').replace('\r', '\\r') + ']' : '[' + s.replace('\n', '\\n').replace('\r', '\\r') + ']'; }
public void trace(String label, String xml, Boolean coalescing) {
    System.debug('== ' + label + ' ' + coalescing);
    try {
        XmlStreamReader r = new XmlStreamReader(xml);
        r.setCoalescing(coalescing);
        for (Integer i = 0; i < 12 && r.hasNext(); i++) {
            r.next();
            String line = r.getEventType().name() + ' ' + r.getLocation();
            if (r.hasText()) line += ' ' + q(r.getText());
            if (r.getEventType() == XmlTag.PROCESSING_INSTRUCTION) line += ' ' + q(r.getPIData());
            if (r.getEventType() == XmlTag.START_ELEMENT && r.getAttributeCount() > 0) line += ' @' + q(r.getAttributeValueAt(0));
            System.debug(line);
        }
    } catch (Exception e) {
        System.debug('! ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
String x = 'x'.repeat(100);
String w = 'x'.repeat(9000);
for (Boolean co : new List<Boolean>{ false, true }) {
    trace('cdata bracket', '<a><![CDATA[p]q]]></a>', co);
    trace('cdata brackets', '<a><![CDATA[]p]]q]]]></a>', co);
    trace('cdata lf', '<a><![CDATA[p\nq]]></a>', co);
    trace('cdata lf first', '<a><![CDATA[\npq]]></a>', co);
    trace('cdata lf last', '<a><![CDATA[pq\n]]></a>', co);
    trace('cdata crlf', '<a><![CDATA[p\r\nq]]></a>', co);
    trace('cdata crlf first', '<a><![CDATA[\r\npq]]></a>', co);
    trace('cdata cr', '<a><![CDATA[p\rq]]></a>', co);
    trace('cdata both', '<a><![CDATA[p]q\nr]s]]></a>', co);
    trace('cdata then tag', '<a><![CDATA[p\nq]]><b/></a>', co);
    trace('cdata then text', '<a><![CDATA[p\nq]]>tail</a>', co);
    trace('cdata across first load', '<a><![CDATA[' + x + ']]></a>', co);
    trace('cdata across buffer', '<a><![CDATA[' + w + ']]></a>', co);
    trace('cdata at 8100', '<a><![CDATA[' + 'x'.repeat(8100) + ']]></a>', co);
    trace('cdata across buffer with bracket', '<a><![CDATA[' + 'x'.repeat(4000) + ']' + 'x'.repeat(5000) + ']]></a>', co);
    trace('cdata across buffer with lf', '<a><![CDATA[' + 'x'.repeat(4000) + '\n' + 'x'.repeat(5000) + ']]></a>', co);
    trace('cdata after long text', '<a>' + 'x'.repeat(8150) + '<![CDATA[' + x + ']]></a>', co);
}
trace('comment across buffer', '<a><!--' + w + '--><b/></a>', false);
trace('comment with lf across buffer', '<a><!--' + 'x'.repeat(4000) + '\n' + 'x'.repeat(5000) + '--><b/></a>', false);
trace('comment before root', '<!--' + w + '--><a/>', false);
trace('instruction across buffer', '<a><?p ' + w + '?><b/></a>', false);
trace('instruction with lf across buffer', '<a><?p ' + 'x'.repeat(4000) + '\r\n' + 'x'.repeat(5000) + '?><b/></a>', false);
trace('attribute across buffer', '<a k="' + w + '"><b/></a>', false);
trace('attribute with lf across buffer', '<a k="' + 'x'.repeat(4000) + '\n' + 'x'.repeat(5000) + '"><b/></a>', false);
trace('tags across buffer', '<a>' + '<bbbbbbbbbb/>'.repeat(3) + '<c k="' + 'x'.repeat(8100) + '"/><ddddddddddddddddddddddddddddddddddddddd></ddddddddddddddddddddddddddddddddddddddd></a>', false);
trace('white space across buffer', '<a><b k="' + 'x'.repeat(8170) + '"/>' + ' '.repeat(60) + '<c/></a>', false);
trace('tag name on the boundary', '<a><b k="' + 'x'.repeat(8185) + '"/><cccccccccccccccccccccccccccccc/></a>', false);
trace('comment on the first load', '<a><!--' + x + '--><b/></a>', false);
trace('end tag after long comment', '<a><!--' + w + '-->\n</a>', false);
trace('text after long comment', '<a><!--' + w + '-->tail</a>', false);
