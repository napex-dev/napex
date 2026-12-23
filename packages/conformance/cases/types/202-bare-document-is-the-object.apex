// A bare Document is the object, not Dom.Document.
List<String> out = new List<String>();
Document d = new Document(Name = 'Doc');
out.add('bare ' + d.Name);
Schema.Document s = d;
out.add('schema ' + s.Name);
List<Document> l = new List<Document>{ s };
out.add('list ' + l);
Dom.Document x = new Dom.Document();
Object o = x;
out.add('instanceof ' + (o instanceof Document) + ' ' + (o instanceof Dom.Document));
for (String y : out) System.debug(y);
