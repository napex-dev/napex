// XmlStreamReader: entities, CDATA, comments, instructions, whitespace and coalescing.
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
brief('entities', new XmlStreamReader('<a k="&lt;&gt;&amp;&quot;&apos;&#65;&#x42;">x &lt;&gt; &amp; &quot; &apos; &#65;&#x1F600; y</a>'));
brief('entity only', new XmlStreamReader('<a>&amp;</a>'));
brief('cdata', new XmlStreamReader('<a>one<![CDATA[<two>&amp;]]>three<![CDATA[]]></a>'));
brief('cdata only', new XmlStreamReader('<a><![CDATA[x]]></a>'));
brief('comments', new XmlStreamReader('<!--before--><a>one<!--mid-->two<!----></a><!--after-->'));
brief('instructions', new XmlStreamReader('<?first?><a><?p  q r  ?>t<?s ?></a><?last x?>'));
brief('whitespace', new XmlStreamReader('  \n<a> \n <b> </b>\t<c>  x  </c> </a>\n  '));
brief('line ends', new XmlStreamReader('<a k="1\r\n2\t3\n4&#10;5">x\r\ny\rz</a>'));
brief('gt in text', new XmlStreamReader('<a k=">">1 > 0 ]] </a>'));
brief('single quotes', new XmlStreamReader('<a k=\'v"w\' >t</a >'));
brief('unicode', new XmlStreamReader('<aé ø="æ">☃</aé>'));
brief('doctype', new XmlStreamReader('<!DOCTYPE a><a>t</a>'));
brief('doctype entity', new XmlStreamReader('<!DOCTYPE a [<!ENTITY t "Title">]><a k="&t;">Name &t;!</a>'));
brief('doctype external', new XmlStreamReader('<!DOCTYPE a SYSTEM "http://example.com/a.dtd"><a>t</a>'));
brief('byte order mark', new XmlStreamReader('﻿<a/>'));
brief('standalone', new XmlStreamReader('<?xml version="1.1" standalone="yes"?><a/>'));
XmlStreamReader c0t = new XmlStreamReader('<a k="&lt;&gt;&amp;&quot;&apos;&#65;&#x42;">x &lt;&gt; &amp; &quot; &apos; &#65;&#x1F600; y</a>');
c0t.setCoalescing(true);
brief('coalescing true entities', c0t);
XmlStreamReader c0f = new XmlStreamReader('<a k="&lt;&gt;&amp;&quot;&apos;&#65;&#x42;">x &lt;&gt; &amp; &quot; &apos; &#65;&#x1F600; y</a>');
c0f.setCoalescing(false);
brief('coalescing false entities', c0f);
XmlStreamReader c1t = new XmlStreamReader('<a>&amp;</a>');
c1t.setCoalescing(true);
brief('coalescing true entity only', c1t);
XmlStreamReader c1f = new XmlStreamReader('<a>&amp;</a>');
c1f.setCoalescing(false);
brief('coalescing false entity only', c1f);
XmlStreamReader c2t = new XmlStreamReader('<a>one<![CDATA[<two>&amp;]]>three<![CDATA[]]></a>');
c2t.setCoalescing(true);
brief('coalescing true cdata', c2t);
XmlStreamReader c2f = new XmlStreamReader('<a>one<![CDATA[<two>&amp;]]>three<![CDATA[]]></a>');
c2f.setCoalescing(false);
brief('coalescing false cdata', c2f);
XmlStreamReader c3t = new XmlStreamReader('<a><![CDATA[x]]></a>');
c3t.setCoalescing(true);
brief('coalescing true cdata only', c3t);
XmlStreamReader c3f = new XmlStreamReader('<a><![CDATA[x]]></a>');
c3f.setCoalescing(false);
brief('coalescing false cdata only', c3f);
XmlStreamReader c4t = new XmlStreamReader('<!--before--><a>one<!--mid-->two<!----></a><!--after-->');
c4t.setCoalescing(true);
brief('coalescing true comments', c4t);
XmlStreamReader c4f = new XmlStreamReader('<!--before--><a>one<!--mid-->two<!----></a><!--after-->');
c4f.setCoalescing(false);
brief('coalescing false comments', c4f);
XmlStreamReader c5t = new XmlStreamReader('<?first?><a><?p  q r  ?>t<?s ?></a><?last x?>');
c5t.setCoalescing(true);
brief('coalescing true instructions', c5t);
XmlStreamReader c5f = new XmlStreamReader('<?first?><a><?p  q r  ?>t<?s ?></a><?last x?>');
c5f.setCoalescing(false);
brief('coalescing false instructions', c5f);
XmlStreamReader c6t = new XmlStreamReader('  \n<a> \n <b> </b>\t<c>  x  </c> </a>\n  ');
c6t.setCoalescing(true);
brief('coalescing true whitespace', c6t);
XmlStreamReader c6f = new XmlStreamReader('  \n<a> \n <b> </b>\t<c>  x  </c> </a>\n  ');
c6f.setCoalescing(false);
brief('coalescing false whitespace', c6f);
XmlStreamReader c7t = new XmlStreamReader('<a k="1\r\n2\t3\n4&#10;5">x\r\ny\rz</a>');
c7t.setCoalescing(true);
brief('coalescing true line ends', c7t);
XmlStreamReader c7f = new XmlStreamReader('<a k="1\r\n2\t3\n4&#10;5">x\r\ny\rz</a>');
c7f.setCoalescing(false);
brief('coalescing false line ends', c7f);
XmlStreamReader v = new XmlStreamReader('<?xml version="1.1"?><a/>');
System.debug(q(v.getVersion()));
v.next();
System.debug(q(v.getVersion()));
