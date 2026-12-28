// XmlStreamReader: input that is not well formed, and where each error is raised.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t') + ']'; }
public String fail(Exception e) { return '! ' + e.getTypeName() + ': ' + e.getMessage(); }
public void parse(String label, String xml) {
    System.debug('== ' + label);
    try {
        XmlStreamReader r = new XmlStreamReader(xml);
        String events = '';
        try {
            while (r.hasNext()) {
                r.next();
                events += r.getEventType().name() + ' ';
            }
            System.debug('ok ' + events);
        } catch (Exception e) {
            System.debug('after ' + events);
            System.debug(fail(e));
            try { System.debug('then hasNext ' + r.hasNext()); } catch (Exception f) { System.debug('then hasNext ' + fail(f)); }
            try { System.debug('then event ' + r.getEventType()); } catch (Exception f) { System.debug('then event ' + fail(f)); }
        }
    } catch (Exception e) {
        System.debug('new ' + fail(e));
    }
}
parse('0', '');
parse('1', ' ');
parse('2', 'text');
parse('3', '<');
parse('4', '<a');
parse('5', '<a>');
parse('6', '<a><b></a>');
parse('7', '<a></b>');
parse('8', '</a>');
parse('9', '<a/><b/>');
parse('10', '<a/>text');
parse('11', '<a/> ');
parse('12', 'x<a/>');
parse('13', '<a>&nope;</a>');
parse('14', '<a>&amp</a>');
parse('15', '<a>& b</a>');
parse('16', '<a k="&nope;"/>');
parse('17', '<a k=v/>');
parse('18', '<a k/>');
parse('19', '<a k="1" k="2"/>');
parse('20', '<a k="<"/>');
parse('21', '<a k="1"l="2"/>');
parse('22', '<a k="1/>');
parse('23', '<1a/>');
parse('24', '< a/>');
parse('25', '<a><!--x</a>');
parse('26', '<a><!-- a -- b --></a>');
parse('27', '<a><![CDATA[x</a>');
parse('28', '<a><?p</a>');
parse('29', ' <?xml version="1.0"?><a/>');
parse('31', '<a>]]></a>');
parse('32', '<a>\n\n  <b></c>\n</a>');
parse('33', '<a xmlns:p=""/>');
parse('34', '<a>&#0;</a>');
parse('36', '{"a":1}');
parse('37', '<?xml version="1.0"?>');
parse('38', '<!--only-->');
parse('39', '<a></a></a>');
parse('null', null);
