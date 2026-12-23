// XmlStreamWriter: the document dlrs builds for a package manifest, and the other write calls.
XmlStreamWriter w = new XmlStreamWriter();
w.writeStartDocument('UTF-8', '1.0');
w.writeStartElement(null, 'Package', null);
w.writedefaultNamespace('http://soap.sforce.com/2006/04/metadata');
w.writeStartElement(null, 'types', null);
w.writeStartElement(null, 'members', null);
w.writeCharacters('A &amp; B');
w.writeEndElement();
w.writeStartElement(null, 'name', null);
w.writeCharacters('CustomMetadata');
w.writeEndElement();
w.writeEndElement();
w.writeStartElement(null, 'version', null);
w.writeCharacters('68.0');
w.writeEndElement();
w.writeEndElement();
w.writeEndDocument();
System.debug('manifest ' + w.getXmlString());
w.close();

XmlStreamWriter x = new XmlStreamWriter();
x.writeStartDocument(null, '1.0');
x.writeStartElement('p', 'root', 'urn:sb');
x.writeNamespace('p', 'urn:sb');
x.writeAttribute(null, null, 'id', 'a<b&"c"');
x.writeAttribute('p', 'urn:sb', 'q', '1');
x.writeComment('note');
x.writeEmptyElement(null, 'empty', null);
x.writeStartElement(null, 'text', null);
x.writeCharacters('1 < 2 & 3 > 2 "q" \'s\'');
x.writeEndElement();
x.writeStartElement(null, 'data', null);
x.writeCData('raw <b>');
x.writeEndElement();
x.writeEndElement();
x.writeEndDocument();
System.debug('other ' + x.getXmlString());

XmlStreamWriter y = new XmlStreamWriter();
y.writeStartElement(null, 'open', null);
y.writeCharacters('x');
System.debug('unclosed ' + y.getXmlString());
System.debug('length ' + y.getXmlString().length());

XmlStreamWriter z = new XmlStreamWriter();
System.debug('empty [' + z.getXmlString() + ']');
try {
    z.writeCharacters(null);
    System.debug('null chars [' + z.getXmlString() + ']');
} catch (Exception e) {
    System.debug('null chars: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    XmlStreamWriter v = new XmlStreamWriter();
    v.writeEndElement();
    System.debug('end with nothing open [' + v.getXmlString() + ']');
} catch (Exception e) {
    System.debug('end with nothing open: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    XmlStreamWriter v = new XmlStreamWriter();
    v.writeStartElement(null, 'a', null);
    v.writeEndDocument();
    System.debug('end document closes [' + v.getXmlString() + ']');
} catch (Exception e) {
    System.debug('end document: ' + e.getTypeName() + ': ' + e.getMessage());
}
