// Dom.Document.load and walking the tree (dlrs reads a package manifest back).
String xml = '<?xml version="1.0" encoding="UTF-8"?>\n<Package xmlns="http://soap.sforce.com/2006/04/metadata">\n  <types>\n    <members>A &amp; B</members>\n    <members>C</members>\n    <name>CustomMetadata</name>\n  </types>\n  <version id="v1" p:x="2" xmlns:p="urn:p">68.0</version>\n  <empty/>\n  <!-- note -->\n</Package>';
Dom.Document doc = new Dom.Document();
doc.load(xml);
Dom.XmlNode root = doc.getRootElement();
System.debug('root ' + root.getName() + ' ns ' + root.getNamespace() + ' type ' + root.getNodeType());
System.debug('children ' + root.getChildren().size() + ' elements ' + root.getChildElements().size());
for (Dom.XmlNode n : root.getChildElements()) {
    System.debug('child ' + n.getName() + ' text [' + n.getText() + '] elements ' + n.getChildElements().size() + ' attrs ' + n.getAttributeCount());
}
Dom.XmlNode types = root.getChildElement('types', 'http://soap.sforce.com/2006/04/metadata');
System.debug('types found ' + (types != null));
for (Dom.XmlNode m : types.getChildElements()) System.debug('member ' + m.getName() + ' = ' + m.getText());
Dom.XmlNode version = root.getChildElement('version', 'http://soap.sforce.com/2006/04/metadata');
System.debug('version text ' + version.getText() + ' id ' + version.getAttribute('id', null) + ' attr key ' + version.getAttributeKeyAt(0) + ' value ' + version.getAttributeValue('id', null));
System.debug('parent ' + version.getParent().getName());
System.debug('node types ' + types.getNodeType() + ' ' + types.getChildren()[0].getNodeType());
System.debug('xml ' + doc.toXmlString());
try {
    Dom.Document bad = new Dom.Document();
    bad.load('<a><b></a>');
    System.debug('bad loaded');
} catch (Exception e) {
    System.debug('bad: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Dom.Document empty = new Dom.Document();
    System.debug('empty root ' + empty.getRootElement());
} catch (Exception e) {
    System.debug('empty: ' + e.getTypeName() + ': ' + e.getMessage());
}
Dom.Document built = new Dom.Document();
Dom.XmlNode r = built.createRootElement('Root', null, null);
r.addChildElement('item', null, null).addTextNode('one');
r.addChildElement('item', null, null).setAttribute('k', 'v');
System.debug('built ' + built.toXmlString());
