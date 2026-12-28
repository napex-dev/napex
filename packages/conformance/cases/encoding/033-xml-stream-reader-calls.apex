// XmlStreamReader: calls in the wrong state, bad indexes, nulls, nextTag and the location.
public String q(Object s) { return s == null ? 'null' : '[' + String.valueOf(s).replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t') + ']'; }
public String fail(Exception e) { return '! ' + e.getTypeName() + ': ' + e.getMessage(); }
XmlStreamReader r = new XmlStreamReader('<a x="1"><b>t</b> <c/>u</a>');
try { System.debug('nextTag 0 ' + q(r.nextTag())); } catch (Exception e) { System.debug('nextTag 0 ' + fail(e)); }
try { System.debug(' at ' + q(r.getEventType())); } catch (Exception e) { System.debug(' at ' + fail(e)); }
try { System.debug(' name ' + q(r.getLocalName())); } catch (Exception e) { System.debug(' name ' + fail(e)); }
try { System.debug('nextTag 1 ' + q(r.nextTag())); } catch (Exception e) { System.debug('nextTag 1 ' + fail(e)); }
try { System.debug(' at ' + q(r.getEventType())); } catch (Exception e) { System.debug(' at ' + fail(e)); }
try { System.debug(' name ' + q(r.getLocalName())); } catch (Exception e) { System.debug(' name ' + fail(e)); }
try { System.debug('nextTag 2 ' + q(r.nextTag())); } catch (Exception e) { System.debug('nextTag 2 ' + fail(e)); }
try { System.debug(' at ' + q(r.getEventType())); } catch (Exception e) { System.debug(' at ' + fail(e)); }
try { System.debug(' name ' + q(r.getLocalName())); } catch (Exception e) { System.debug(' name ' + fail(e)); }
try { System.debug('text nextTag ' + q(r.nextTag())); } catch (Exception e) { System.debug('text nextTag ' + fail(e)); }
try { System.debug('at ' + q(r.getEventType())); } catch (Exception e) { System.debug('at ' + fail(e)); }
r = new XmlStreamReader('<a x="1"><b>t</b> <c/>u</a>');
r.next();
try { System.debug('getAttributeLocalName -1 ' + q(r.getAttributeLocalName(-1))); } catch (Exception e) { System.debug('getAttributeLocalName -1 ' + fail(e)); }
try { System.debug('getAttributeLocalName 1 ' + q(r.getAttributeLocalName(1))); } catch (Exception e) { System.debug('getAttributeLocalName 1 ' + fail(e)); }
try { System.debug('getAttributeLocalName null ' + q(r.getAttributeLocalName(null))); } catch (Exception e) { System.debug('getAttributeLocalName null ' + fail(e)); }
try { System.debug('getAttributeNamespace -1 ' + q(r.getAttributeNamespace(-1))); } catch (Exception e) { System.debug('getAttributeNamespace -1 ' + fail(e)); }
try { System.debug('getAttributeNamespace 1 ' + q(r.getAttributeNamespace(1))); } catch (Exception e) { System.debug('getAttributeNamespace 1 ' + fail(e)); }
try { System.debug('getAttributeNamespace null ' + q(r.getAttributeNamespace(null))); } catch (Exception e) { System.debug('getAttributeNamespace null ' + fail(e)); }
try { System.debug('getAttributePrefix -1 ' + q(r.getAttributePrefix(-1))); } catch (Exception e) { System.debug('getAttributePrefix -1 ' + fail(e)); }
try { System.debug('getAttributePrefix 1 ' + q(r.getAttributePrefix(1))); } catch (Exception e) { System.debug('getAttributePrefix 1 ' + fail(e)); }
try { System.debug('getAttributePrefix null ' + q(r.getAttributePrefix(null))); } catch (Exception e) { System.debug('getAttributePrefix null ' + fail(e)); }
try { System.debug('getAttributeType -1 ' + q(r.getAttributeType(-1))); } catch (Exception e) { System.debug('getAttributeType -1 ' + fail(e)); }
try { System.debug('getAttributeType 1 ' + q(r.getAttributeType(1))); } catch (Exception e) { System.debug('getAttributeType 1 ' + fail(e)); }
try { System.debug('getAttributeType null ' + q(r.getAttributeType(null))); } catch (Exception e) { System.debug('getAttributeType null ' + fail(e)); }
try { System.debug('getAttributeValueAt -1 ' + q(r.getAttributeValueAt(-1))); } catch (Exception e) { System.debug('getAttributeValueAt -1 ' + fail(e)); }
try { System.debug('getAttributeValueAt 1 ' + q(r.getAttributeValueAt(1))); } catch (Exception e) { System.debug('getAttributeValueAt 1 ' + fail(e)); }
try { System.debug('getAttributeValueAt null ' + q(r.getAttributeValueAt(null))); } catch (Exception e) { System.debug('getAttributeValueAt null ' + fail(e)); }
try { System.debug('getNamespacePrefix -1 ' + q(r.getNamespacePrefix(-1))); } catch (Exception e) { System.debug('getNamespacePrefix -1 ' + fail(e)); }
try { System.debug('getNamespacePrefix 1 ' + q(r.getNamespacePrefix(1))); } catch (Exception e) { System.debug('getNamespacePrefix 1 ' + fail(e)); }
try { System.debug('getNamespacePrefix null ' + q(r.getNamespacePrefix(null))); } catch (Exception e) { System.debug('getNamespacePrefix null ' + fail(e)); }
try { System.debug('getNamespaceURIAt -1 ' + q(r.getNamespaceURIAt(-1))); } catch (Exception e) { System.debug('getNamespaceURIAt -1 ' + fail(e)); }
try { System.debug('getNamespaceURIAt 1 ' + q(r.getNamespaceURIAt(1))); } catch (Exception e) { System.debug('getNamespaceURIAt 1 ' + fail(e)); }
try { System.debug('getNamespaceURIAt null ' + q(r.getNamespaceURIAt(null))); } catch (Exception e) { System.debug('getNamespaceURIAt null ' + fail(e)); }
try { System.debug('value null null ' + q(r.getAttributeValue(null, null))); } catch (Exception e) { System.debug('value null null ' + fail(e)); }
try { System.debug('value x ' + q(r.getAttributeValue(null, 'x'))); } catch (Exception e) { System.debug('value x ' + fail(e)); }
try { System.debug('uri null ' + q(r.getNamespaceURI(null))); } catch (Exception e) { System.debug('uri null ' + fail(e)); }
try { r.setCoalescing(null); System.debug('coalescing null ok'); } catch (Exception e) { System.debug('coalescing null ' + fail(e)); }
try { r.setNamespaceAware(null); System.debug('aware null ok'); } catch (Exception e) { System.debug('aware null ' + fail(e)); }
try { r.setNamespaceAware(false); r.setCoalescing(true); System.debug('switched late ok'); } catch (Exception e) { System.debug('switched late ' + fail(e)); }
while (r.hasNext()) r.next();
try { System.debug('next at end ' + q(r.next())); } catch (Exception e) { System.debug('next at end ' + fail(e)); }
try { System.debug('nextTag at end ' + q(r.nextTag())); } catch (Exception e) { System.debug('nextTag at end ' + fail(e)); }
try { System.debug('after ' + q(r.getEventType())); } catch (Exception e) { System.debug('after ' + fail(e)); }
r = new XmlStreamReader('<a/>');
try { System.debug('start nextTag ' + q(r.nextTag())); } catch (Exception e) { System.debug('start nextTag ' + fail(e)); }
try { System.debug('end nextTag ' + q(r.nextTag())); } catch (Exception e) { System.debug('end nextTag ' + fail(e)); }
try { System.debug('end nextTag again ' + q(r.nextTag())); } catch (Exception e) { System.debug('end nextTag again ' + fail(e)); }
r = new XmlStreamReader('<a>t</a>');
try { System.debug('0 first ' + q(r.nextTag())); } catch (Exception e) { System.debug('0 first ' + fail(e)); }
try { System.debug('0 second ' + q(r.nextTag())); } catch (Exception e) { System.debug('0 second ' + fail(e)); }
try { System.debug('0 at ' + q(r.getEventType())); } catch (Exception e) { System.debug('0 at ' + fail(e)); }
r = new XmlStreamReader('<a><!--c--> <?p?> <![CDATA[ ]]><b/></a>');
try { System.debug('1 first ' + q(r.nextTag())); } catch (Exception e) { System.debug('1 first ' + fail(e)); }
try { System.debug('1 second ' + q(r.nextTag())); } catch (Exception e) { System.debug('1 second ' + fail(e)); }
try { System.debug('1 at ' + q(r.getEventType())); } catch (Exception e) { System.debug('1 at ' + fail(e)); }
r = new XmlStreamReader('<a><![CDATA[z]]></a>');
try { System.debug('2 first ' + q(r.nextTag())); } catch (Exception e) { System.debug('2 first ' + fail(e)); }
try { System.debug('2 second ' + q(r.nextTag())); } catch (Exception e) { System.debug('2 second ' + fail(e)); }
try { System.debug('2 at ' + q(r.getEventType())); } catch (Exception e) { System.debug('2 at ' + fail(e)); }
r = new XmlStreamReader('<!DOCTYPE a><a/>');
try { System.debug('3 first ' + q(r.nextTag())); } catch (Exception e) { System.debug('3 first ' + fail(e)); }
try { System.debug('3 second ' + q(r.nextTag())); } catch (Exception e) { System.debug('3 second ' + fail(e)); }
try { System.debug('3 at ' + q(r.getEventType())); } catch (Exception e) { System.debug('3 at ' + fail(e)); }
r = new XmlStreamReader('<a/>');
try { System.debug('location ' + q(r.getLocation())); } catch (Exception e) { System.debug('location ' + fail(e)); }
System.debug(String.valueOf(r).substringBefore(':'));
r = new XmlStreamReader('<a>\n  <bb k="1">text</bb>\n</a>');
while (r.hasNext()) {
    r.next();
    System.debug(q(r.getLocation()));
}
