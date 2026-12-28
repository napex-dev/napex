// A text that is not coalesced and runs over character 64, where the parser's first load ends: plain, with a ] and with line breaks, before a tag, an end tag and CDATA.
public void trace(String label, String xml) {
    System.debug('== ' + label);
    try {
        XmlStreamReader r = new XmlStreamReader(xml);
        for (Integer i = 0; i < 10 && r.hasNext(); i++) {
            r.next();
            String line = r.getEventType().name() + ' ' + r.getLocation();
            if (r.hasText()) line += ' ' + r.getText().length() + ' [' + r.getText().left(3).replace('\n', '\\n') + '..' + r.getText().right(3).replace('\n', '\\n') + ']';
            System.debug(line);
        }
    } catch (Exception e) {
        System.debug('! ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
String pad = '<a><b k="' + 'x'.repeat(44) + '"/>';
trace('plain before end tag', '<a>' + 'x'.repeat(100) + '</a>');
trace('plain before amp', '<a>' + 'x'.repeat(100) + '&amp;y</a>');
trace('plain ends at 64', '<a>' + 'x'.repeat(61) + '<b/></a>');
trace('plain ends at 65', '<a>' + 'x'.repeat(62) + '<b/></a>');
trace('plain from 65', pad + '<c/>' + 'x'.repeat(10) + '<b/></a>');
trace('indent over 64', pad + '\n    <c/></a>');
trace('indent over 64 before end', pad + '\n    </a>');
trace('crlf indent over 64', pad + '\r\n    <c/></a>');
trace('spaces over 64 then lf', pad + '    \n<c/></a>');
trace('lf only at 63', pad + '\n<c/></a>');
trace('lf at 62', '<a>' + 'x'.repeat(59) + '\n<c/></a>');
trace('lf at 63', '<a>' + 'x'.repeat(60) + '\n<c/></a>');
trace('lf at 64', '<a>' + 'x'.repeat(61) + '\n<c/></a>');
trace('lf after 64', '<a>' + 'x'.repeat(70) + '\n' + 'y'.repeat(5) + '<b/></a>');
trace('lf after 64 before end', '<a>' + 'x'.repeat(70) + '\n</a>');
trace('lf before 64, long', '<a>x\ny' + 'z'.repeat(100) + '</a>');
trace('bracket before 64, long', '<a>x]y' + 'z'.repeat(100) + '</a>');
trace('bracket after 64', '<a>' + 'x'.repeat(70) + ']y<b/></a>');
trace('two lf over 64', pad + '\n  t\n  <c/></a>');
trace('two lf after 64', '<a>' + 'x'.repeat(70) + '\nq\nr<b/></a>');
trace('text over 64 starting with lf', pad + '\n' + 'w'.repeat(30) + '<c/></a>');
trace('cdata over 64 after text', '<a>' + 'x'.repeat(50) + '<![CDATA[' + 'c'.repeat(30) + ']]>t</a>');
