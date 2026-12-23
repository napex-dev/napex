// A Blob in JSON: a bare Blob, one in a Map or a List is its base64 text; a Blob field of an SObject is written as an object and cannot be read back into the SObject, from either form.
List<String> out = new List<String>();
Blob b = Blob.valueOf('Test 1 Body');
out.add('bare ' + JSON.serialize(b));
out.add('map ' + JSON.serialize(new Map<String, Object>{ 'Body' => b }));
out.add('list ' + JSON.serialize(new List<Blob>{ b }));
out.add('empty ' + JSON.serialize(Blob.valueOf('')));
StaticResource r = new StaticResource(Name = 'Test 1', Body = b);
out.add('sobject ' + JSON.serialize(r));
out.add('sobject empty body ' + JSON.serialize(new StaticResource(Name = 'e', Body = Blob.valueOf(''))));
out.add('sobject null body ' + JSON.serialize(new StaticResource(Name = 'n')));
Blob bare = (Blob) JSON.deserialize('"SGVsbG8="', Blob.class);
out.add('bare back ' + bare.toString() + ' ' + bare.size());
Map<String, Blob> m = (Map<String, Blob>) JSON.deserialize('{"a":"SGk="}', Map<String, Blob>.class);
out.add('map back ' + m.get('a').toString());
try { JSON.deserialize('{"Body":"SGk=","Name":"n"}', StaticResource.class); out.add('string into field ok'); } catch (Exception e) { out.add('string into field ' + e.getTypeName() + ' ' + e.getMessage()); }
try { JSON.deserialize('{"Name":"n","Body":"SGk="}', StaticResource.class); out.add('string into field later ok'); } catch (Exception e) { out.add('string into field later ' + e.getTypeName() + ' ' + e.getMessage()); }
try { JSON.deserialize(JSON.serialize(r), StaticResource.class); out.add('round trip ok'); } catch (Exception e) { out.add('round trip ' + e.getTypeName() + ' ' + e.getMessage()); }
try { JSON.deserialize('{"Body":null,"Name":"n"}', StaticResource.class); out.add('null into field ok'); } catch (Exception e) { out.add('null into field ' + e.getTypeName() + ' ' + e.getMessage()); }
try { JSON.deserialize('"%%%"', Blob.class); out.add('bad base64 ok'); } catch (Exception e) { out.add('bad base64 ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
